import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { TokenRequestDto, TokenResponseDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  private readonly expiresIn = 3600; // 1 hour in seconds

  constructor(private readonly jwtService: JwtService) {}

  async generateToken(dto: TokenRequestDto): Promise<TokenResponseDto> {
    const expectedApiKey = process.env.API_KEY || process.env.API_TOKEN;

    if (!expectedApiKey) {
      throw new UnauthorizedException('API_KEY not configured');
    }

    if (dto.api_key !== expectedApiKey) {
      throw new UnauthorizedException('Invalid API key');
    }

    const payload = {
      sub: 'api-client',
      type: 'access',
    };

    const accessToken = this.jwtService.sign(payload, {
      expiresIn: this.expiresIn,
    });

    return {
      access_token: accessToken,
      token_type: 'Bearer',
      expires_in: this.expiresIn,
    };
  }

  validateToken(token: string): boolean {
    try {
      this.jwtService.verify(token);
      return true;
    } catch {
      return false;
    }
  }
}
