import { toast } from '@/hooks/use-toast';

export const copyText = (text: string) => navigator.clipboard.writeText(text)
  .then(() => toast({ title: 'Copied' }), () => toast({ title: 'Your browser did not allow copying', variant: 'destructive' }));
