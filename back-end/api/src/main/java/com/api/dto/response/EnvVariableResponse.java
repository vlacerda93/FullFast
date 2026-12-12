package com.api.dto.response;

import java.time.Instant;

public record EnvVariableResponse(
        Long id,
        Long applicationId,
        String key,
        String maskedValue,
        Instant updatedAt
) {}
