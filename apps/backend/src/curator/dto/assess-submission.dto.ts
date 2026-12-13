import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class AssessSubmissionDto {
  @IsIn(['kurang_baik', 'cukup', 'baik', 'baik_sekali'])
  predicate: 'kurang_baik' | 'cukup' | 'baik' | 'baik_sekali';

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  score?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

