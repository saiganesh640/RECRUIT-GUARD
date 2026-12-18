import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

const API_URL = 'http://127.0.0.1:8000/api';

export interface JobAnalysisRequest {
  title: string;
  location?: string;
  department?: string;
  salary_range?: string;
  salary: number | null;
  experience_years: number;
  company_profile: string;
  description: string;
  requirements: string;
  benefits: string;
  telecommuting?: string;
  has_company_logo?: string;
  has_questions?: string;
  employment_type?: string;
  required_experience?: string;
  required_education?: string;
  industry?: string;
  function?: string;
  employer_requests_fee: boolean;
  fee_amount_inr: number;
}

export interface JobAnalysisResponse {
  success: boolean;
  overall_status?: string;
  overall_risk_score?: number;
  is_fraudulent?: boolean;
  job_text_analysis?: { prediction?: number; status?: string; model_score?: number | null };
  salary_analysis?: {
    warning?: boolean;
    message?: string;
    benchmark?: { salary_p10?: number; salary_median?: number; salary_p90?: number };
  };
  recruitment_fee_flag?: boolean;
  fee_amount_inr?: number;
  disclaimer?: string;
  status?: string;
  prediction?: number;
  label?: string;
  [key: string]: unknown;
}

@Injectable({ providedIn: 'root' })
export class AnalysisService {
  constructor(private http: HttpClient) {}

  analyzeJob(data: JobAnalysisRequest): Observable<JobAnalysisResponse> {
    return this.http.post<JobAnalysisResponse>(`${API_URL}/analyze/job`, data);
  }

  history(): Observable<any> {
    return this.http.get<any>(`${API_URL}/history`);
  }
}
