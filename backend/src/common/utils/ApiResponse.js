/**
 * Standardized API response envelope.
 * All successful responses should use this format.
 */
class ApiResponse {
  /**
   * @param {number} statusCode - HTTP status code
   * @param {*} data - Response data
   * @param {string} message - Success message
   * @param {object} meta - Additional metadata (pagination, etc.)
   */
  constructor(statusCode, data, message = 'Success', meta = null) {
    this.success = statusCode < 400;
    this.statusCode = statusCode;
    this.message = message;
    this.data = data;

    if (meta) {
      this.meta = meta;
    }
  }

  // Common factory methods
  static ok(data, message = 'Success', meta = null) {
    return new ApiResponse(200, data, message, meta);
  }

  static created(data, message = 'Created successfully') {
    return new ApiResponse(201, data, message);
  }

  static noContent(message = 'Deleted successfully') {
    return new ApiResponse(204, null, message);
  }

  /**
   * Send the response via Express res object
   * @param {import('express').Response} res
   */
  send(res) {
    const body = {
      success: this.success,
      message: this.message,
      data: this.data,
    };

    if (this.meta) {
      body.meta = this.meta;
    }

    return res.status(this.statusCode).json(body);
  }
}

module.exports = ApiResponse;
