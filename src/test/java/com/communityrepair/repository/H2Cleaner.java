package com.communityrepair.repository;

import jakarta.persistence.EntityManager;

/** Empties every table, children first, so each H2 test starts from a known state. */
public final class H2Cleaner {

    private H2Cleaner() {
    }

    public static void deleteAll(EntityManager em) {
        em.getTransaction().begin();
        em.createQuery("DELETE FROM Comment").executeUpdate();
        em.createQuery("DELETE FROM StatusChange").executeUpdate();
        em.createQuery("DELETE FROM Issue").executeUpdate();
        em.createQuery("DELETE FROM Category").executeUpdate();
        em.createQuery("DELETE FROM User").executeUpdate();
        em.getTransaction().commit();
        em.clear();
    }
}
