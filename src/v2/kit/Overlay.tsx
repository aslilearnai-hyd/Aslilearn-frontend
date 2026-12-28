import { useRef, type ReactElement, type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import * as Popover from '@radix-ui/react-popover';
import { X } from 'lucide-react';
import { useIsMobile } from '@/hooks/use-mobile';
import { IconButton } from './basics';

type WindowProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  trigger?: ReactElement;
};

/** A part inside that wants the focus says so with data-first (the option list does). */
const focusFirst = (e: Event) => {
  const first = (e.currentTarget as HTMLElement).querySelector<HTMLElement>('[data-first]');
  if (first) { e.preventDefault(); first.focus(); }
  return Boolean(first);
};

/** A window over the page. In the middle on a computer, from the bottom on a phone. `side` is for long forms. */
export function Window({ open, onOpenChange, title, note, children, footer, trigger, side, onSend }:
  WindowProps & { note?: string; footer?: ReactNode; side?: boolean;
  /** The window is a form: Enter sends it, and the button in the footer has type="submit". */ onSend?: () => void }) {
  const from = useRef<HTMLElement | null>(null);
  // Radix gives the focus back only to its own trigger; a window can also be opened from a table row or a menu
  // (Safari does not focus a tapped button: then nothing had the focus, and Radix knows better)
  const giveBack = (e: Event) => { if (from.current?.isConnected && from.current !== document.body) { e.preventDefault(); from.current.focus(); } };
  const inside = <><div className="window-body">{children}</div>{footer && <footer className="window-foot">{footer}</footer>}</>;
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
      <Dialog.Portal>
        <Dialog.Overlay className="veil" />
        <Dialog.Content className={`window ${side ? 'window-side' : ''}`} onOpenAutoFocus={(e) => { from.current = document.activeElement as HTMLElement; if (!focusFirst(e)) { e.preventDefault(); (e.currentTarget as HTMLElement).focus(); } }} onCloseAutoFocus={giveBack} {...(note ? {} : { 'aria-describedby': undefined })}>
          <header className="window-head">
            <div>
              <Dialog.Title>{title}</Dialog.Title>
              {note && <Dialog.Description className="soft">{note}</Dialog.Description>}
            </div>
            <Dialog.Close asChild><IconButton icon={X} label="Close" /></Dialog.Close>
          </header>
          {onSend ? <form className="window-form" noValidate onSubmit={(e) => { e.preventDefault(); e.stopPropagation(); onSend(); }}>{inside}</form> : inside}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Opens next to its button on a computer and as a sheet from the bottom on a phone. */
export function Pop({ open, onOpenChange, title, trigger, children, align = 'start' }:
  WindowProps & { trigger: ReactElement; align?: 'start' | 'end' }) {
  const phone = useIsMobile();
  if (phone) return <Window open={open} onOpenChange={onOpenChange} title={title} trigger={trigger}>{children}</Window>;
  return (
    <Popover.Root open={open} onOpenChange={onOpenChange} modal>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="pop" align={align} sideOffset={8} collisionPadding={12} aria-label={title} onOpenAutoFocus={focusFirst}>
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
