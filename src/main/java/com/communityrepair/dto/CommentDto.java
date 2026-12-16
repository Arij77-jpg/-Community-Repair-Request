package com.communityrepair.dto;

import com.communityrepair.model.Comment;

/** A comment, for the staff page or (public comments only) the resident's tracking page. */
public record CommentDto(String author, String body, String createdAt, boolean internal) {

    public static CommentDto forStaff(Comment comment) {
        return new CommentDto(comment.getAuthor().getFullName(), comment.getBody(),
                Times.format(comment.getCreatedAt()), comment.isInternal());
    }

    public static CommentDto forPublic(Comment comment) {
        return new CommentDto("Repair team", comment.getBody(), Times.format(comment.getCreatedAt()), false);
    }
}
