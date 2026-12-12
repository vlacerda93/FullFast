package com.api.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpsertEnvVariableRequest(
        @NotBlank @Size(max = 120) String key,
        @NotBlank String value
) {}