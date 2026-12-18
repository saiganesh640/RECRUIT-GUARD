import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({ selector:'app-signup', standalone:true, imports:[CommonModule,ReactiveFormsModule,RouterLink], templateUrl:'./signup.component.html' })
export class SignupComponent {
  loading=false; error='';
  form=this.fb.group({ full_name:['',[Validators.required,Validators.minLength(2)]], email:['',[Validators.required,Validators.email]], password:['',[Validators.required,Validators.minLength(8)]] });
  constructor(private fb:FormBuilder, private auth:AuthService, private router:Router) {}
  submit():void {
    if(this.form.invalid){this.form.markAllAsTouched();return;}
    this.loading=true; this.error='';
    this.auth.signup({full_name:this.form.value.full_name!,email:this.form.value.email!,password:this.form.value.password!}).subscribe({
      next:()=>this.router.navigate(['/dashboard']),
      error:e=>{this.error=e.error?.detail||'Unable to create account.';this.loading=false;}
    });
  }
}
