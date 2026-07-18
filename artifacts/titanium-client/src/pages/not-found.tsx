import React from 'react';
export default function NotFound() {
  return (
    <div className="flex items-center justify-center h-full w-full">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-primary mb-4">404</h1>
        <p className="text-xl text-muted-foreground">Sector not found.</p>
      </div>
    </div>
  );
}
