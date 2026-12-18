import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { NavbarComponent } from '../../shared/components/navbar/navbar.component';
import { AnalysisService } from '../../core/services/analysis.service';
import { JobAnalysisRequest } from '../../core/services/analysis.service';

@Component({
  selector: 'app-analyze-job',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, NavbarComponent],
  templateUrl: './analyze-job.component.html',
  styleUrl: './analyze-job.component.scss'
})
export class AnalyzeJobComponent {
  isLoading = false;
  errorMessage = '';

  analyzeJobForm = this.fb.group({
    title: ['', Validators.required],
    location: [''],
    department: [''],
    salary_range: [''],
    salary: [null as number | null, [Validators.min(0)]],
    experience_years: [0, [Validators.min(0)]],
    company_profile: [''],
    description: ['', Validators.required],
    requirements: [''],
    benefits: [''],
    telecommuting: [''],
    has_company_logo: [''],
    has_questions: [''],
    employment_type: [''],
    required_experience: [''],
    required_education: [''],
    industry: [''],
    function: [''],
    employer_requests_fee: [false, Validators.required],
    fee_amount_inr: [0, [Validators.min(0)]]
  });

  constructor(
    private fb: FormBuilder,
    private api: AnalysisService,
    private router: Router
  ) {}

  onSubmit(): void {
    if (this.analyzeJobForm.invalid) {
      this.analyzeJobForm.markAllAsTouched();
      return;
    }

    const raw = this.analyzeJobForm.getRawValue();
    const feeRequested = raw.employer_requests_fee === true;
    const feeAmount = feeRequested ? Number(raw.fee_amount_inr || 0) : 0;

    if (feeRequested && feeAmount <= 0) {
      this.errorMessage = 'Enter the recruitment fee amount requested from the applicant.';
      return;
    }

    const payload: JobAnalysisRequest = {
      title: String(raw.title || '').trim(),
      location: raw.location || '',
      department: raw.department || '',
      salary_range: raw.salary_range || '',
      salary: raw.salary === null || raw.salary === undefined ? null : Number(raw.salary),
      // This experience field is collected for the posting record only.
      // It is not used as an EMSCAD text feature or a salary-risk input.
      experience_years: Number(raw.experience_years || 0),
      company_profile: raw.company_profile || '',
      description: raw.description || '',
      requirements: raw.requirements || '',
      benefits: raw.benefits || '',
      telecommuting: raw.telecommuting || '',
      has_company_logo: raw.has_company_logo || '',
      has_questions: raw.has_questions || '',
      employment_type: raw.employment_type || '',
      required_experience: raw.required_experience || '',
      required_education: raw.required_education || '',
      industry: raw.industry || '',
      function: raw.function || '',
      employer_requests_fee: feeRequested,
      fee_amount_inr: feeAmount
    };

    this.isLoading = true;
    this.errorMessage = '';

    this.api.analyzeJob(payload).subscribe({
      next: response => {
        this.isLoading = false;
        this.router.navigate(['/analysis-result'], {
          state: { jobData: payload, analysisResponse: response, analysisType: 'job' }
        });
      },
      error: error => {
        this.isLoading = false;
        this.errorMessage =
          error.error?.detail ||
          error.error?.message ||
          'Unable to analyze this job posting. Check that the RecruitGuard backend is running.';
      }
    });
  }

  clearForm(): void {
    this.analyzeJobForm.reset({
      title: '',
      location: '',
      department: '',
      salary_range: '',
      salary: null,
      experience_years: 0,
      company_profile: '',
      description: '',
      requirements: '',
      benefits: '',
      telecommuting: '',
      has_company_logo: '',
      has_questions: '',
      employment_type: '',
      required_experience: '',
      required_education: '',
      industry: '',
      function: '',
      employer_requests_fee: false,
      fee_amount_inr: 0
    });
    this.errorMessage = '';
  }
}
