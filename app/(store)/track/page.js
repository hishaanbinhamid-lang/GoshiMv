import TrackForm from '@/components/TrackForm';

export const metadata = { title: 'Track your order' };

export default function TrackPage() {
  return (
    <div className="container-x mt-10 max-w-md">
      <h1 className="text-4xl">Track your order</h1>
      <p className="mt-2 text-sm text-mute">
        Enter the order number from your SMS or confirmation page, and the phone number you used at checkout.
      </p>
      <TrackForm />
    </div>
  );
}
