import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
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
// all casualties of the accident loaded from the server (null = not loaded)
const mockAll = vi.hoisted(() => ({ value: null as unknown }));
vi.mock('../../hooks/useAccidentCasualties', () => ({
  useAccidentCasualties: () => mockAll.value,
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
  beforeEach(() => { mockAll.value = null; });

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

  it('shows all casualties loaded for the accident, bolding the ones matching the filters', () => {
    const killed = casualty({ _id: 1 });
    const severe1 = casualty({ _id: 2, injury_severity_hebrew: 'פצוע קשה' });
    const severe2 = casualty({ _id: 3, injury_severity_hebrew: 'פצוע קשה' });
    mockAll.value = [killed, severe1, severe2];
    // default filter: killed only, so the map has only the killed casualty
    render(<AccidentPopUp data={killed} casualties={[killed]} language="he" />);
    expect(screen.getByText('casualties (3):', { exact: false })).toBeTruthy();
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[0].style.fontWeight).toBe('bold');
    expect(items[1].style.fontWeight).toBe('');
    expect(screen.getByText('BoldMatchesFilter')).toBeTruthy();
  });

  it('does not bold anything when every casualty matches the filters', () => {
    const a = casualty({ _id: 1 });
    const b = casualty({ _id: 2 });
    mockAll.value = [a, b];
    render(<AccidentPopUp data={a} casualties={[a, b]} language="he" />);
    expect(screen.getAllByRole('listitem').every((li) => li.style.fontWeight === '')).toBe(true);
    expect(screen.queryByText('BoldMatchesFilter')).toBeNull();
  });

  it('keeps the clicked casualty even if the loaded list lacks it', () => {
    const severe = casualty({ _id: 1, injury_severity_hebrew: 'פצוע קשה' });
    const moderate = casualty({ _id: 2, injury_severity_hebrew: 'פצוע בינוני' });
    // loaded without moderate, but the map has the moderate casualty
    mockAll.value = [severe];
    render(<AccidentPopUp data={moderate} casualties={[moderate]} language="he" />);
    expect(screen.getByText('casualties (2):', { exact: false })).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });
});
