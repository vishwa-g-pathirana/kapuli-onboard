// src/dto/response.dto.ts
export class ResponseDto<T = any> {
  status: boolean;
  message: string;
  data?: T;

  constructor(status: boolean, message: string, data?: T) {
    this.status = status;
    this.message = message;
    if (data !== undefined) this.data = data;
  }

  static success<T>(data: T, message = 'Success') {
    return new ResponseDto<T>(true, message, data);
  }

  static error(message = 'Error', data?: any) {
    return new ResponseDto(false, message, data);
  }
}
