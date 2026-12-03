import React from 'react';
import { useDemo } from '../context/DemoContext';
import { RestaurantStorefront } from './website/RestaurantStorefront';

export const LandingPage: React.FC = () => {
  const { authUser } = useDemo();
  return <RestaurantStorefront showPlatformPortalStrip={Boolean(authUser)} />;
};
