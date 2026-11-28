// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import '../../src/i18n';
import ReviewForm from '../../src/components/reviews/ReviewForm';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function fillReview() {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Your Name', { exact: false }), 'Audit customer');
  await user.type(screen.getByLabelText('Email Address', { exact: false }), 'review@example.test');
  await user.type(screen.getByLabelText('Your Review', { exact: false }), 'A helpful team with clear and timely communication.');
  return user;
}

it('can choose an accessible rating and shows the pending confirmation following a successful submission', async () => {
  const fetch = vi.fn(async () => Response.json({ ok: true }, { status: 201 }));
  vi.stubGlobal('fetch', fetch);
  render(<ReviewForm siteKey={null} />);
  const user = await fillReview();
  await user.click(screen.getByRole('radio', { name: '5 stars' }));
  await user.click(screen.getByRole('button', { name: 'Submit Review' }));
  await screen.findByRole('status');
  expect(screen.getByRole('status').textContent).toMatch(/once our team has checked it/i);
  const [, request] = fetch.mock.calls[0] as unknown as [string, RequestInit];
  expect(JSON.parse(String(request.body))).toMatchObject({ email: 'review@example.test', rating: 5 });
});

it('shows an error and allows another attempt after an API failure', async () => {
  const fetch = vi.fn(async () => Response.json({ error: 'fixture failure' }, { status: 500 }));
  vi.stubGlobal('fetch', fetch);
  render(<ReviewForm siteKey={null} />);
  const user = await fillReview();
  await user.click(screen.getByRole('radio', { name: '4 stars' }));
  await user.click(screen.getByRole('button', { name: 'Submit Review' }));
  expect((await screen.findByRole('alert')).textContent).toMatch(/try again/i);
  expect((screen.getByRole('button', { name: 'Submit Review' }) as HTMLButtonElement).disabled).toBe(false);
});
