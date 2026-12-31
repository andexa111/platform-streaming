import { IsString, IsOptional, IsIn, IsBoolean, IsObject, IsInt, Min, Max } from 'class-validator';

export class OnboardingProfileDto {
  @IsString()
  fullName: string;

  @IsString()
  phone: string;

  @IsOptional()
  @IsString()
  phName?: string;

  @IsOptional()
  @IsString()
  schoolName?: string;

  @IsIn(['kontributor', 'peserta_umum', 'peserta_pelajar'])
  roleTarget: 'kontributor' | 'peserta_umum' | 'peserta_pelajar';
}

export class AcceptTosDto {
  @IsBoolean()
  agreed: boolean;
}

export class FinalFormDto {
  @IsObject()
  extraFormData: Record<string, any>;
}

export class CreateMyFilmDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  synopsis?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  durationMinutes?: number;

  @IsOptional()
  @IsString()
  genre?: string;

  @IsOptional()
  @IsInt()
  @Min(1900)
  @Max(2100)
  releaseYear?: number;

  @IsOptional()
  @IsString()
  posterUrl?: string;

  @IsOptional()
  @IsString()
  trailerUrl?: string;

  @IsOptional()
  @IsString()
  gdriveUrl?: string;

  @IsOptional()
  @IsString()
  originalityDocUrl?: string;

  @IsOptional()
  @IsObject()
  crewData?: any;
}

export class UpdateMyFilmDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  synopsis?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  durationMinutes?: number;

  @IsOptional()
  @IsString()
  genre?: string;

  @IsOptional()
  @IsInt()
  @Min(1900)
  @Max(2100)
  releaseYear?: number;

  @IsOptional()
  @IsString()
  posterUrl?: string;

  @IsOptional()
  @IsString()
  trailerUrl?: string;

  @IsOptional()
  @IsString()
  gdriveUrl?: string;

  @IsOptional()
  @IsString()
  originalityDocUrl?: string;

  @IsOptional()
  @IsString()
  paymentProofUrl?: string;

  @IsOptional()
  @IsObject()
  crewData?: any;
}

export class CreateSubmissionDto {
  @IsOptional()
  @IsInt()
  myFilmId?: number;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  synopsis?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  durationMinutes?: number;

  @IsOptional()
  @IsString()
  genre?: string;

  @IsOptional()
  @IsInt()
  @Min(1900)
  @Max(2100)
  releaseYear?: number;

  @IsOptional()
  @IsString()
  posterUrl?: string;

  @IsOptional()
  @IsString()
  trailerUrl?: string;

  @IsOptional()
  @IsString()
  gdriveUrl?: string;

  @IsOptional()
  @IsString()
  originalityDocUrl?: string;

  @IsOptional()
  @IsString()
  paymentProofUrl?: string;

  @IsOptional()
  @IsObject()
  crewData?: any;
}

export class VerifyDocsDto {
  @IsBoolean()
  approved: boolean;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class ReviewSubmissionDto {
  @IsIn(['ACCEPT', 'REVISION_REQUIRED'])
  action: 'ACCEPT' | 'REVISION_REQUIRED';

  @IsOptional()
  @IsString()
  note?: string;
}

export class PublishSubmissionDto {
  @IsString()
  video_id: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  coin_price?: number;
}

export class UpdatePortalProfileDto {
  @IsOptional()
  @IsString()
  fullName?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  phName?: string;

  @IsOptional()
  @IsString()
  schoolName?: string;
}

