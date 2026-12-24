import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type LegalTableRow = readonly [label: string, detail: string];

/** Two-column table for legal pages. Rows stack on narrow screens. */
@Component({
  selector: 'app-legal-table',
  templateUrl: './legal-table.html',
  styleUrl: './legal-table.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class LegalTable {
  headings = input.required<LegalTableRow>();
  rows = input.required<readonly LegalTableRow[]>();
}
