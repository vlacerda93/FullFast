package com.api.dto.reponse;

public record AuthResponse(
        String token,
        String type,
        Long expiresInMs,
        UserSummaryResponse user
) {
    public AuthResponse(String token, Long expiresInMs, UserSummaryResponse user) {
        this(token, "Bearer", expiresInMs, user);
    }
}
