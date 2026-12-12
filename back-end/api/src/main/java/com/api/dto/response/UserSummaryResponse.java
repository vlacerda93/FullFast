package com.api.dto.response;

public record UserSummaryResponse(
        Long id,
        String githubLogin,
        String name,
        String email
) {}
