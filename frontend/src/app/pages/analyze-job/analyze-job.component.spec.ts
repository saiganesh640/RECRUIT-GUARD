import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AnalyzeJobComponent } from './analyze-job.component';

describe('AnalyzeJobComponent', () => {
  let component: AnalyzeJobComponent;
  let fixture: ComponentFixture<AnalyzeJobComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AnalyzeJobComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(AnalyzeJobComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
