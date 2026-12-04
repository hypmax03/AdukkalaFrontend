import React, { useEffect } from 'react';
import { useDemo } from '../../context/DemoContext';

const isConfigured = (value?: string) =>
  Boolean(value && !value.toLowerCase().startsWith('configure '));

/**
 * Dynamically synchronizes page title, meta description, canonical URL,
 * robots indexing rules (noindex on private/admin routes), and JSON-LD
 * Restaurant/Menu/BreadcrumbList structured data.
 */
export const SeoHead: React.FC = () => {
  const { activeWorkspace, websiteConfig, categories, menuItems } = useDemo();

  useEffect(() => {
    const isPublicView = activeWorkspace === 'landing';

    const metaByView = {
      landing: {
        title: 'ADUKKALA | അടുക്കള — Authentic Kerala Restaurant & Online Ordering',
        description:
          'From the aromatic kitchens of Malabar to the traditional flavours of Kerala, അടുക്കള brings you authentic Kerala food, prepared with love and served with tradition.'
      },
      tracking: {
        title: 'Order Concierge — ADUKKALA | അടുക്കള',
        description: 'Track your live ADUKKALA table or delivery order, view order history, and manage your guest pass.'
      },
      profile: {
        title: 'My Profile — ADUKKALA | അടുക്കള',
        description: 'View your personal ADUKKALA account details, role access, and order history.'
      },
      waiter: {
        title: 'Service Station — ADUKKALA | അടുക്കള',
        description: 'Internal kitchen and floor service terminal for ADUKKALA.'
      },
      owner: {
        title: 'Admin Dashboard — ADUKKALA | അടുക്കള',
        description: 'Restaurant management dashboard for ADUKKALA.'
      },
      qr: {
        title: 'Table QR Standees — ADUKKALA | അടുക്കള',
        description: 'QR ordering directory for ADUKKALA dining tables.'
      },
      website: {
        title: 'Site Studio — ADUKKALA | അടുക്കള',
        description: 'Brand and storefront configuration studio for ADUKKALA.'
      },
      login: {
        title: 'Login — ADUKKALA | അടുക്കള',
        description: 'Authenticated login portal for ADUKKALA Customers, Staff, Managers, and Admins.'
      },
      unauthorized: {
        title: 'Unauthorized — ADUKKALA | അടുക്കള',
        description: 'Role-restricted access notice for ADUKKALA.'
      },
      'not-found': {
        title: '404 Page Not Found — ADUKKALA | അടുക്കള',
        description: 'The requested page could not be found on ADUKKALA.'
      }
    }[activeWorkspace];

    document.title = metaByView.title;

    const ensureMeta = (attr: 'name' | 'property', key: string, content: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    ensureMeta('name', 'description', metaByView.description);
    ensureMeta('name', 'robots', isPublicView ? 'index, follow' : 'noindex, nofollow');
    ensureMeta('property', 'og:title', metaByView.title);
    ensureMeta('property', 'og:description', metaByView.description);
    ensureMeta('name', 'twitter:title', metaByView.title);
    ensureMeta('name', 'twitter:description', metaByView.description);

    // Canonical URL
    const baseOrigin =
      isConfigured(websiteConfig.websiteUrl)
        ? websiteConfig.websiteUrl.replace(/\/$/, '')
        : window.location.origin;
    ensureMeta('property', 'og:image', `${baseOrigin}/images/og-thumbnail.webp`);
    ensureMeta('name', 'twitter:image', `${baseOrigin}/images/og-thumbnail.webp`);
    const canonicalHref =
      activeWorkspace === 'landing' ? `${baseOrigin}/` : `${baseOrigin}/?view=${activeWorkspace}`;

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalHref);

    // JSON-LD Structured Data (strictly matching visible & configured state, no fabricated ratings)
    const restaurantNode: Record<string, unknown> = {
      '@type': 'Restaurant',
      '@id': `${baseOrigin}/#restaurant`,
      name: websiteConfig.restaurantName || 'ADUKKALA',
      alternateName: websiteConfig.malayalamName || 'അടുക്കള',
      description: websiteConfig.heroSubheadline,
      servesCuisine: 'Kerala cuisine',
      priceRange: websiteConfig.priceRange || '₹₹',
      url: baseOrigin,
      logo: `${baseOrigin}/images/adukkala-logo.png`,
      image: `${baseOrigin}/images/og-thumbnail.webp`,
      hasMenu: {
        '@type': 'Menu',
        name: 'ADUKKALA Authentic Kerala Menu',
        hasMenuSection: categories.map((cat) => ({
          '@type': 'MenuSection',
          name: cat.name,
          description: cat.description,
          hasMenuItem: menuItems
            .filter((m) => m.category === cat.name && m.isAvailable)
            .slice(0, 8)
            .map((dish) => ({
              '@type': 'MenuItem',
              name: dish.name,
              description: dish.description,
              image: dish.image.startsWith('http') ? dish.image : `${baseOrigin}${dish.image}`,
              offers: {
                '@type': 'Offer',
                price: dish.price,
                priceCurrency: 'INR',
                availability: 'https://schema.org/InStock'
              }
            }))
        }))
      }
    };

    if (isConfigured(websiteConfig.phone)) {
      restaurantNode.telephone = websiteConfig.phone;
    }
    if (isConfigured(websiteConfig.address)) {
      restaurantNode.address = {
        '@type': 'PostalAddress',
        streetAddress: websiteConfig.address
      };
    }
    if (isConfigured(websiteConfig.openingHours)) {
      restaurantNode.openingHours = websiteConfig.openingHours;
    }

    const breadcrumbItems = [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'ADUKKALA Home',
        item: `${baseOrigin}/`
      }
    ];
    if (activeWorkspace !== 'landing') {
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 2,
        name: metaByView.title.split('—')[0].trim(),
        item: canonicalHref
      });
    }

    const graph = {
      '@context': 'https://schema.org',
      '@graph': [
        restaurantNode,
        {
          '@type': 'Organization',
          '@id': `${baseOrigin}/#organization`,
          name: 'ADUKKALA',
          alternateName: 'അടുക്കള',
          logo: `${baseOrigin}/images/adukkala-logo.png`,
          url: baseOrigin
        },
        {
          '@type': 'WebSite',
          '@id': `${baseOrigin}/#website`,
          name: 'ADUKKALA | അടുക്കള',
          url: baseOrigin
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: breadcrumbItems
        }
      ]
    };

    let script = document.getElementById('adukkala-jsonld') as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = 'adukkala-jsonld';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(graph);
  }, [activeWorkspace, websiteConfig, categories, menuItems]);

  return null;
};
