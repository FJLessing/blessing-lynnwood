import { Component } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { ProtectedContact } from '../../components/protected-contact/protected-contact';

@Component({
  selector: 'app-privacy-policy',
  imports: [TranslateModule, ProtectedContact],
  templateUrl: './privacy-policy.html',
  styleUrl: './privacy-policy.css',
})
export class PrivacyPolicy {}
