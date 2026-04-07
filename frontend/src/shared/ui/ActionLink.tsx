import type { PropsWithChildren } from 'react';
import type { LinkProps } from 'react-router-dom';
import { ButtonLink } from '@/shared/ui/Button';

type ActionLinkProps = PropsWithChildren<LinkProps>;

export function ActionLink({ children, className, ...props }: ActionLinkProps) {
  return (
    <ButtonLink variant="primary" size="sm" className={className} {...props}>
      {children}
    </ButtonLink>
  );
}
