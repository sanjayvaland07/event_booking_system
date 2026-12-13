import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PaginationControls } from './PaginationControls';

describe('PaginationControls', () => {
  it('renders nothing when total is 0', () => {
    const { container } = render(
      <PaginationControls
        meta={{
          page: 1,
          limit: 9,
          total: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        }}
        onPageChange={vi.fn()}
      />,
    );

    expect(container.firstChild).toBeNull();
  });

  it('calls onPageChange for page buttons, Previous, and Next', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();

    render(
      <PaginationControls
        meta={{
          page: 2,
          limit: 9,
          total: 25,
          totalPages: 3,
          hasNextPage: true,
          hasPreviousPage: true,
        }}
        onPageChange={onPageChange}
      />,
    );

    const nav = screen.getByRole('navigation', { name: /pagination/i });
    expect(nav).toHaveTextContent(/Page 2 of 3/i);
    expect(nav).toHaveTextContent(/25 total/i);

    await user.click(screen.getByRole('button', { name: /previous/i }));
    expect(onPageChange).toHaveBeenCalledWith(1);

    await user.click(screen.getByRole('button', { name: '3' }));
    expect(onPageChange).toHaveBeenCalledWith(3);

    await user.click(screen.getByRole('button', { name: /next/i }));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });
});
