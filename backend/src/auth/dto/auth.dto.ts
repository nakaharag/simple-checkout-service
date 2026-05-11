import { IsString, IsNotEmpty } from 'class-validator';

export class TokenRequestDto {
  @IsString()
  @IsNotEmpty()
  api_key!: string;
}

export interface TokenResponseDto {
  access_token: string;
  token_type: string;
  expires_in: number;
}
