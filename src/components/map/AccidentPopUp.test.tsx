import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Accident } from '../../types';
import AccidentPopUp from './AccidentPopUp';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string) => k }),
}));
// render the popup content inline, without a leaflet map
vi.mock('react-leaflet', () => ({
  Popup: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const casualty = (overrides: Partial<Accident>): Accident => ({
  _id: 1,
  accident_timestamp: '2023-01-01 10:00',
  injured_type_hebrew: 'הולך רגל',
  injury_severity_hebrew: 'הרוג',
  vehicle_vehicle_type_hebrew: 'הולך רגל',
  sex_hebrew: 'זכר',
  age_group_hebrew: '20-24',
  population_type_hebrew: 'יהודים',
  ...overrides,
} as Accident);

describe('AccidentPopUp', () => {
  it('shows a single Who line for one casualty', () => {
    const x = casualty({});
    render(<AccidentPopUp data={x} casualties={[x]} language="he" />);
    expect(screen.getByText('Who:', { exact: false })).toBeTruthy();
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('lists every casualty of the accident with a count', () => {
    const a = casualty({ _id: 1 });
    const b = casualty({ _id: 2, injury_severity_hebrew: 'פצוע קשה', sex_hebrew: 'נקבה' });
    render(<AccidentPopUp data={b} casualties={[a, b]} language="he" />);
    expect(screen.getByText('casualties (2):', { exact: false })).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });
});
