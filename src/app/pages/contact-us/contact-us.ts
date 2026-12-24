import { Component, signal, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { HttpClient } from '@angular/common/http';

interface ContactFormData {
  name: string;
  email: string;
  phone: string;
  message: string;
}

@Component({
  selector: 'app-contact-us',
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule],
  templateUrl: './contact-us.html',
  styleUrl: './contact-us.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactUs {
  private http = inject(HttpClient);
  private translate = inject(TranslateService);

  // Spam-protected contact details (split to avoid simple scrapers)
  private emailParts = ['betsles', 'myblessing.co.za'];
  private phoneNumbers = [
    ['+27', '83', '881', '1734'],
    ['+27', '83', '324', '3172']
  ];
  readonly revealedEmail = signal(false);
  readonly revealedPhone = signal(false);
  readonly copyTarget = signal<string | null>(null);

  readonly formData = signal<ContactFormData>({
    name: '',
    email: '',
    phone: '',
    message: '',
  });

  /** Honeypot, hidden from people. The mail handler rejects anything that fills it in. */
  readonly referralCode = signal('');

  readonly acceptedTerms = signal(false);
  readonly isSubmitting = signal(false);
  readonly submitStatus = signal<'idle' | 'success' | 'error'>('idle');
  readonly errorMessage = signal('');

  updateField(field: keyof ContactFormData, value: string) {
    this.formData.update((data) => ({ ...data, [field]: value }));
  }

  onSubmit() {
    if (this.isSubmitting() || !this.acceptedTerms()) {
      return;
    }

    const data = this.formData();

    // Basic validation
    if (!data.name.trim() || !data.email.trim() || !data.message.trim()) {
      this.errorMessage.set(this.translate.instant('contactPage.errorRequired'));
      this.submitStatus.set('error');
      return;
    }

    if (!this.isValidEmail(data.email)) {
      this.errorMessage.set(this.translate.instant('contactPage.errorEmail'));
      this.submitStatus.set('error');
      return;
    }

    this.isSubmitting.set(true);
    this.submitStatus.set('idle');

    const payload = { ...data, referralCode: this.referralCode() };
    this.http.post('/submission/index.php', payload).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.submitStatus.set('success');
        this.formData.set({ name: '', email: '', phone: '', message: '' });
        this.acceptedTerms.set(false);
      },
      error: (error) => {
        this.isSubmitting.set(false);
        this.submitStatus.set('error');
        this.errorMessage.set(this.translate.instant('contactPage.errorSend'));
        console.error('Contact form submission error:', error);
      },
    });
  }

  revealEmail() {
    this.revealedEmail.set(true);
  }

  revealPhone() {
    this.revealedPhone.set(true);
  }

  getEmail(): string {
    return `${this.emailParts[0]}@${this.emailParts[1]}`;
  }

  getPhones(): string[] {
    return this.phoneNumbers.map((parts) => parts.join(' '));
  }

  getTelHref(phone: string): string {
    return 'tel:' + phone.replace(/\s+/g, '');
  }

  getMailtoHref(): string {
    return 'mailto:' + this.getEmail();
  }

  async copyToClipboard(text: string, target?: string) {
    let copied = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      copied = this.copyWithTextarea(text);
    }

    if (copied && target) {
      this.copyTarget.set(target);
      setTimeout(() => this.copyTarget.set(null), 2000);
    }
  }

  /** For browsers that block or lack the async clipboard API. */
  private copyWithTextarea(text: string): boolean {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const copied = document.execCommand('copy');
    ta.remove();
    return copied;
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}
