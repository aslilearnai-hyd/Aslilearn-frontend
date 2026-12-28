import * as Toast from '@radix-ui/react-toast';
import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { IconButton } from './basics';

/** Short messages. Reads the store that the shared code already writes to with toast({...}). */
export function Messages() {
  const { toasts } = useToast();
  return (
    <Toast.Provider duration={5000} swipeDirection="down">
      {toasts.map(({ id, title, description, variant, action, open, onOpenChange }) => (
        <Toast.Root key={id} open={open} onOpenChange={onOpenChange} className="message">
          {variant === 'destructive' ? <CircleAlert className="mark-bad" aria-hidden="true" /> : <CircleCheck className="mark-ok" aria-hidden="true" />}
          <div>
            {title && <Toast.Title>{title}</Toast.Title>}
            {description && <Toast.Description>{description}</Toast.Description>}
          </div>
          {action}
          <Toast.Close asChild><IconButton icon={X} label="Close message" /></Toast.Close>
        </Toast.Root>
      ))}
      <Toast.Viewport className="messages" />
    </Toast.Provider>
  );
}
