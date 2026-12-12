package com.api.dto.request;

import jakarta.validation.constraints.NotBlank;

public record GitHubLoginRequest(
        @NotBlank(message = "O código de autorização do GitHub é obrigatório")
        String code
) {}