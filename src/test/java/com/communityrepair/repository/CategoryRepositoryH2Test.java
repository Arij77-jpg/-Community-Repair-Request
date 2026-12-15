package com.communityrepair.repository;

import com.communityrepair.model.Category;
import com.communityrepair.model.Role;
import com.communityrepair.model.User;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.Persistence;
import jakarta.persistence.PersistenceException;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Integration test: the repositories' real JPQL queries against a real H2 database.
 * Protects: the queries run, the named parameters bind, and the unique constraints exist.
 */
class CategoryRepositoryH2Test {

    private static EntityManagerFactory emf;
    private EntityManager em;
    private CategoryRepository categories;
    private UserRepository users;

    @BeforeAll
    static void createFactory() {
        emf = Persistence.createEntityManagerFactory("repairTest");
    }

    @AfterAll
    static void closeFactory() {
        emf.close();
    }

    @BeforeEach
    void open() {
        em = emf.createEntityManager();
        categories = new CategoryRepository(em);
        users = new UserRepository(em);
        em.getTransaction().begin();
        em.createQuery("DELETE FROM Category").executeUpdate();
        em.createQuery("DELETE FROM User").executeUpdate();
        em.getTransaction().commit();
    }

    @AfterEach
    void close() {
        if (em.getTransaction().isActive()) {
            em.getTransaction().rollback();
        }
        em.close();
    }

    private void inTransaction(Runnable work) {
        em.getTransaction().begin();
        work.run();
        em.getTransaction().commit();
        em.clear();
    }

    @Test
    void findAllReturnsCategoriesSortedByName() {
        inTransaction(() -> {
            categories.save(new Category("Plumbing", null));
            categories.save(new Category("Electricity", null));
        });

        List<Category> all = categories.findAll();

        assertEquals(List.of("Electricity", "Plumbing"), all.stream().map(Category::getName).toList());
    }

    @Test
    void findActiveSkipsInactiveCategories() {
        inTransaction(() -> {
            categories.save(new Category("Plumbing", null));
            Category old = new Category("Old category", null);
            old.setActive(false);
            categories.save(old);
        });

        assertEquals(List.of("Plumbing"), categories.findActive().stream().map(Category::getName).toList());
    }

    @Test
    void existsByNameIgnoresCase() {
        inTransaction(() -> categories.save(new Category("Plumbing", null)));

        assertTrue(categories.existsByName("plumbing"));
        assertTrue(categories.existsByName("PLUMBING"));
        assertFalse(categories.existsByName("Electricity"));
    }

    @Test
    void databaseRejectsADuplicateCategoryName() {
        inTransaction(() -> categories.save(new Category("Plumbing", null)));

        em.getTransaction().begin();
        // With IDENTITY ids, persist() runs the INSERT at once, so the violation can surface there or at flush.
        assertThrows(PersistenceException.class, () -> {
            categories.save(new Category("Plumbing", "same name again"));
            em.flush();
        });
    }

    @Test
    void findByUsernameFindsTheUser() {
        inTransaction(() -> users.save(new User("tech1", "$2a$12$hash", "Tech One", Role.TECHNICIAN)));

        assertTrue(users.findByUsername("tech1").isPresent());
        assertTrue(users.findByUsername("nobody").isEmpty());
        assertEquals(1, users.count());
    }
}
