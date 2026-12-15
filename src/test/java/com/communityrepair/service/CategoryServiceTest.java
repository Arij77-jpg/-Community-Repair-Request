package com.communityrepair.service;

import com.communityrepair.model.Category;
import com.communityrepair.model.Role;
import com.communityrepair.repository.CategoryRepository;
import com.communityrepair.security.CurrentUser;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Unit test with a mocked repository. Protects the category rules: admin only, unique name, trimming. */
@ExtendWith(MockitoExtension.class)
class CategoryServiceTest {

    @Mock
    CategoryRepository categories;

    @Mock
    CurrentUser currentUser;

    @InjectMocks
    CategoryService service;

    @BeforeEach
    void saveReturnsItsArgument() {
        org.mockito.Mockito.lenient().when(categories.save(any())).thenAnswer(call -> call.getArgument(0));
    }

    @Test
    void adminCreatesCategoryWithTrimmedValues() {
        when(categories.existsByName("Plumbing")).thenReturn(false);

        Category created = service.create("  Plumbing  ", "  Leaks  ");

        ArgumentCaptor<Category> saved = ArgumentCaptor.forClass(Category.class);
        verify(categories).save(saved.capture());
        assertEquals("Plumbing", saved.getValue().getName());
        assertEquals("Leaks", saved.getValue().getDescription());
        assertEquals("Plumbing", created.getName());
        verify(currentUser).requireRole(Role.ADMIN);
    }

    @Test
    void blankDescriptionIsStoredAsNull() {
        when(categories.existsByName("Plumbing")).thenReturn(false);

        Category created = service.create("Plumbing", "   ");

        assertNull(created.getDescription());
    }

    @Test
    void duplicateNameIsRejectedAndNothingIsSaved() {
        when(categories.existsByName("Plumbing")).thenReturn(true);

        assertThrows(AlreadyExistsException.class, () -> service.create("Plumbing", null));
        verify(categories, never()).save(any());
    }

    @Test
    void technicianCannotCreateCategory() {
        doThrow(new AccessDeniedException("no")).when(currentUser).requireRole(Role.ADMIN);

        assertThrows(AccessDeniedException.class, () -> service.create("Plumbing", null));
        verify(categories, never()).save(any());
    }

    @Test
    void unknownCategoryIsNotFound() {
        when(categories.findById(99L)).thenReturn(Optional.empty());

        assertThrows(NotFoundException.class, () -> service.get(99L));
    }
}
