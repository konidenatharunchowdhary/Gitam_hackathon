/**
 * Custom error classes for the LLM Proxy Gateway.
 */

class GatewayError extends Error {
  constructor(message, statusCode = 500, type = 'gateway_error') {
    super(message);
    this.name = 'GatewayError';
    this.statusCode = statusCode;
    this.type = type;
  }

  toJSON() {
    return {
      error: {
        type: this.type,
        message: this.message,
      },
    };
  }
}

class InspectionBlockedError extends GatewayError {
  constructor(inspectionReport) {
    super('Request blocked by inspection pipeline', 403, 'inspection_blocked');
    this.name = 'InspectionBlockedError';
    this.inspectionReport = inspectionReport;
  }

  toJSON() {
    return {
      error: {
        type: this.type,
        message: this.message,
        inspection: this.inspectionReport,
      },
    };
  }
}

class ProviderError extends GatewayError {
  constructor(provider, statusCode, upstreamMessage) {
    super(`Provider [${provider}] returned an error: ${upstreamMessage}`, statusCode, 'provider_error');
    this.name = 'ProviderError';
    this.provider = provider;
    this.upstreamMessage = upstreamMessage;
  }

  toJSON() {
    return {
      error: {
        type: this.type,
        message: this.message,
        provider: this.provider,
        upstream_message: this.upstreamMessage,
      },
    };
  }
}

class TenantNotFoundError extends GatewayError {
  constructor(tenantId) {
    super(`Tenant not found: ${tenantId}`, 404, 'tenant_not_found');
    this.name = 'TenantNotFoundError';
    this.tenantId = tenantId;
  }
}

class ValidationError extends GatewayError {
  constructor(message) {
    super(message, 400, 'validation_error');
    this.name = 'ValidationError';
  }
}

class AuthenticationError extends GatewayError {
  constructor(message = 'Invalid or missing API key') {
    super(message, 401, 'authentication_error');
    this.name = 'AuthenticationError';
  }
}

module.exports = {
  GatewayError,
  InspectionBlockedError,
  ProviderError,
  TenantNotFoundError,
  ValidationError,
  AuthenticationError,
};
