package com.api.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

public record UpdateApplicationRequest(
        @Size(max = 100) String name,
        @Size(max = 100) String branch,
        @Size(max = 255) String workflowFile,
        @Min(1) @Max(65535) Integer internalPort
) {}
