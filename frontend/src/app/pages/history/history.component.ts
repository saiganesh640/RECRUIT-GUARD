import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NavbarComponent } from '../../shared/components/navbar/navbar.component';
import { AnalysisService } from '../../core/services/analysis.service';

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './history.component.html',
  styleUrl: './history.component.scss'
})
export class HistoryComponent implements OnInit {
  records: any[] = [];
  loading = true;
  errorMessage = '';

  constructor(private api: AnalysisService) {}

  ngOnInit(): void {
    this.loadHistory();
  }

  loadHistory(): void {
    this.loading = true;
    this.errorMessage = '';

    this.api.history().subscribe({
      next: response => {
        // The API currently returns a list. These fallbacks also support wrapped responses.
        const rows = Array.isArray(response)
          ? response
          : response?.items || response?.history || response?.records || response?.data || [];

        this.records = Array.isArray(rows) ? rows : [];
        this.loading = false;
      },
      error: error => {
        this.records = [];
        this.errorMessage = error.status === 401
          ? 'Your session has expired. Please log in again to view your history.'
          : (error.error?.detail || 'Could not load analysis history. Make sure the backend is running and the history API is available.');
        this.loading = false;
      }
    });
  }

  inputOf(item: any): any {
    const raw = item?.input_summary || item?.input_data || item?.request_data ||
      item?.job_data || item?.input || item?.submitted_data;
    if (typeof raw === 'string') {
      try { return JSON.parse(raw); } catch { return {}; }
    }
    return raw && typeof raw === 'object' ? raw : item || {};
  }

  titleOf(item: any): string {
    const data = this.inputOf(item);
    return data?.title || data?.job_title || item?.job_title || item?.title || 'Job posting';
  }

  companyOf(item: any): string {
    const data = this.inputOf(item);
    return data?.company_name || data?.company || data?.company_profile_name || '';
  }

  salaryOf(item: any): string {
    const data = this.inputOf(item);
    const salary = data?.salary ?? data?.salary_range;
    if (salary === null || salary === undefined || salary === '') return '';
    return typeof salary === 'number' ? `₹${salary.toLocaleString('en-IN')}` : String(salary);
  }

  locationOf(item: any): string {
    const data = this.inputOf(item);
    return data?.location || '';
  }

  statusOf(item: any): string {
    return item?.prediction || item?.result || item?.status ||
      item?.analysis_result?.overall_status || 'Analysis saved';
  }

  statusClass(item: any): string {
    const status = this.statusOf(item).toLowerCase();
    if (status.includes('high') || status.includes('fraud')) return 'bg-red-50 text-red-700 border-red-200';
    if (status.includes('medium') || status.includes('suspicious')) return 'bg-orange-50 text-orange-700 border-orange-200';
    if (status.includes('low') || status.includes('safe') || status.includes('genuine')) return 'bg-green-50 text-green-700 border-green-200';
    return 'bg-slate-50 text-slate-700 border-slate-200';
  }

  dateOf(item: any): string {
    const value = item?.created_at || item?.createdAt || item?.timestamp || item?.date;
    if (!value) return 'Date unavailable';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString();
  }

  detailRows(item: any): { label: string; value: string }[] {
    const data = this.inputOf(item);
    const fields: { label: string; value: unknown }[] = [
      { label: 'Company', value: data?.company_name || data?.company },
      { label: 'Location', value: data?.location },
      { label: 'Employment type', value: data?.employment_type },
      { label: 'Salary', value: this.salaryOf(item) },
      { label: 'Required experience', value: data?.required_experience },
      { label: 'Description', value: data?.description },
      { label: 'Requirements', value: data?.requirements }
    ];
    return fields
      .filter(field => field.value !== null && field.value !== undefined && String(field.value).trim() !== '')
      .map(field => ({ label: field.label, value: String(field.value) }));
  }
}
