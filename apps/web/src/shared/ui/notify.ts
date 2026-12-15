import { toast } from 'react-toastify';

type NoticeOptions = {
  autoClose?: number | false;
};

export function notify(message: string, options?: NoticeOptions): void {
  toast(message, { autoClose: options?.autoClose });
}

export function notifyError(message: string): void {
  toast.error(message);
}
