package com.communityrepair.repository;

import com.communityrepair.model.User;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import java.util.Optional;

/** All database access for users. The EntityManager is used only in repositories (R4). */
@ApplicationScoped
public class UserRepository {

    @PersistenceContext(unitName = "repairPU")
    private EntityManager em;

    protected UserRepository() {
        // for CDI
    }

    /** Used by the H2 integration tests, which have no container. */
    public UserRepository(EntityManager em) {
        this.em = em;
    }

    public Optional<User> findByUsername(String username) {
        return em.createQuery("SELECT u FROM User u WHERE u.username = :username", User.class)
                .setParameter("username", username)
                .getResultStream()
                .findFirst();
    }

    public long count() {
        return em.createQuery("SELECT COUNT(u) FROM User u", Long.class).getSingleResult();
    }

    public User save(User user) {
        em.persist(user);
        return user;
    }
}
