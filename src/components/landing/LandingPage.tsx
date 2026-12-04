import React from 'react';
import { RestaurantStorefront } from '../website/RestaurantStorefront';

export const LandingPage: React.FC = () => {
  return <RestaurantStorefront showPlatformPortalStrip={true} simplifiedDesktop={true} />;
};
