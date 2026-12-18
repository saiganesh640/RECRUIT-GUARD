import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({ selector:'app-login', standalone:true, imports:[CommonModule,ReactiveFormsModule,RouterLink], templateUrl:'./login.component.html' })
export class LoginComponent {
  loading=false; error='';
  form=this.fb.group({ email:['',[Validators.required,Validators.email]], password:['',[Validators.required]] });
  constructor(private fb:FormBuilder, private auth:AuthService, private router:Router) {}
  submit():void {
    if(this.form.invalid){this.form.markAllAsTouched();return;}
    this.loading=true; this.error='';
    this.auth.login({email:this.form.value.email!,password:this.form.value.password!}).subscribe({
      next:()=>this.router.navigate(['/dashboard']),
      error:e=>{this.error=e.error?.detail||'Unable to sign in. Check your details.';this.loading=false;}
    });
  }
}
