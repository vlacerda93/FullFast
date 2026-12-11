package com.api.dto.reponse;

public record GitHubRepoResponse(
        Long id,
        String name,
        String fullName,
        String description,
        String htmlUrl,
        String cloneUrl,
        String defaultBranch,
        boolean privateRepo,
        String language
) {}
