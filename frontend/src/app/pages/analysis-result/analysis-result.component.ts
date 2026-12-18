import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NavbarComponent } from '../../shared/components/navbar/navbar.component';

@Component({
  selector: 'app-analysis-result',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './analysis-result.component.html',
  styleUrl: './analysis-result.component.scss'
})
export class AnalysisResultComponent implements OnInit {
  jobData: Record<string, any> | null = null;
  analysisResponse: any = null;

  ngOnInit(): void {
    this.jobData = history.state?.jobData || null;
    this.analysisResponse = history.state?.analysisResponse || null;
  }

  get riskLabel(): string {
    const rawStatus = String(
      this.analysisResponse?.overall_status ||
      this.analysisResponse?.status ||
      ''
    ).toLowerCase();

    if (rawStatus.includes('unable') || rawStatus.includes('unknown') ||
        rawStatus.includes('unavailable') || rawStatus.includes('insufficient')) {
      return 'Unable to Determine';
    }

    if (rawStatus.includes('high')) return 'High Risk';
    if (rawStatus.includes('medium') || rawStatus.includes('moderate')) return 'Medium Risk';
    if (rawStatus.includes('low')) return 'Low Risk';

    if (rawStatus.includes('fraudulent') || this.analysisResponse?.is_fraudulent === true) {
      return 'High Risk';
    }

    if (rawStatus.includes('legitimate') || rawStatus.includes('safe') ||
        this.analysisResponse?.is_fraudulent === false) {
      return 'Low Risk';
    }

    return 'Unable to Determine';
  }

  get riskDescription(): string {
    switch (this.riskLabel) {
      case 'High Risk':
        return 'Strong warning signals were detected. Verify the employer and job offer independently before proceeding.';
      case 'Medium Risk':
        return 'Some warning signals were detected. Verify the company, salary, and recruitment process carefully.';
      case 'Low Risk':
        return 'No major warning signals were detected by the checks performed. This does not guarantee that the job is genuine.';
      default:
        return 'There was not enough reliable information to determine the risk level. Review the submitted details and try again.';
    }
  }

  get riskPanelClass(): string {
    switch (this.riskLabel) {
      case 'High Risk':
        return 'border-red-200 bg-red-50 text-red-900';
      case 'Medium Risk':
        return 'border-orange-200 bg-orange-50 text-orange-900';
      case 'Low Risk':
        return 'border-green-200 bg-green-50 text-green-900';
      default:
        return 'border-slate-200 bg-white text-slate-800';
    }
  }

  get riskBadgeClass(): string {
    switch (this.riskLabel) {
      case 'High Risk':
        return 'border-red-300 bg-red-100 text-red-800';
      case 'Medium Risk':
        return 'border-orange-300 bg-orange-100 text-orange-800';
      case 'Low Risk':
        return 'border-green-300 bg-green-100 text-green-800';
      default:
        return 'border-slate-300 bg-white text-slate-700';
    }
  }

  get details(): Array<{ label: string; value: string }> {
    if (!this.jobData) return [];
    const labels: Record<string, string> = {
      title: 'Job Title',
      company_profile: 'Company Profile',
      description: 'Job Description',
      requirements: 'Requirements',
      benefits: 'Benefits',
      salary: 'Monthly Salary (INR)',
      salary_range: 'Advertised Salary Range',
      required_experience: 'Years of Experience Required',
      location: 'Job Location',
      department: 'Department',
      employment_type: 'Employment Type',
      required_education: 'Required Education',
      industry: 'Industry',
      function: 'Function',
      employer_requests_fee: 'Recruitment Fee Requested',
      fee_amount_inr: 'Recruitment Fee Amount (INR)'
    };

    return Object.entries(this.jobData)
      .filter(([key]) => key in labels)
      .map(([key, value]) => ({
        label: labels[key],
        value: key === 'employer_requests_fee'
          ? (value ? 'Yes' : 'No')
          : (value === null || value === '' || value === undefined ? 'Not provided' : String(value))
      }));
  }
}
