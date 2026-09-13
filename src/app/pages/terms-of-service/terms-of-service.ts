import { Component } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { ProtectedContact } from '../../components/protected-contact/protected-contact';

@Component({
  selector: 'app-terms-of-service',
  imports: [TranslateModule, ProtectedContact],
  templateUrl: './terms-of-service.html',
  styleUrl: './terms-of-service.css',
})
export class TermsOfService {}
