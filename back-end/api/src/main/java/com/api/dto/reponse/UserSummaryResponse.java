package com.api.dto.reponse;

public record UserSummaryResponse(
        Long id,
        String githubLogin,
        String name,
        String email
) {}
