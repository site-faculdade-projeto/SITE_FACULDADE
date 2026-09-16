import React from 'react';
import { resolveMediaUrl } from '@/lib/mediaUrl';
import { getCustomPagePath, normalizeCustomPage } from '@/lib/customPages';

const getTextAlignClass = (align) => {
  if (align === 'center') return 'text-center';
  if (align === 'right') return 'text-right';
  if (align === 'justify') return 'text-justify';
  return 'text-left';
};

const getMaxWidthClass = (maxWidth) => {
  if (maxWidth === 'narrow') return 'max-w-3xl';
  if (maxWidth === 'full') return 'max-w-none';
  return 'max-w-5xl';
};

const normalizeLinkUrl = (value) => {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw) || raw.startsWith('/') || raw.startsWith('#')) return raw;
  return getCustomPagePath(raw);
};

const getGalleryColumnsClass = (mobileColumns, desktopColumns) => {
  const mobileClass = mobileColumns === 2 ? 'grid-cols-2' : 'grid-cols-1';
  const desktopClassMap = {
    1: 'lg:grid-cols-1',
    2: 'lg:grid-cols-2',
    3: 'lg:grid-cols-3',
    4: 'lg:grid-cols-4'
  };
  return `${mobileClass} ${desktopClassMap[desktopColumns] || 'lg:grid-cols-3'}`;
};

const getColumnSpanClass = (mobileColumns, desktopColumns, columnSpan) => {
  const mobileSpan = Math.max(1, Math.min(mobileColumns || 1, columnSpan || 1));
  const desktopSpan = Math.max(1, Math.min(desktopColumns || 1, columnSpan || 1));
  const spanClassMap = {
    1: 'col-span-1',
    2: 'col-span-2',
    3: 'col-span-3',
    4: 'col-span-4'
  };
  const desktopSpanClassMap = {
    1: 'lg:col-span-1',
    2: 'lg:col-span-2',
    3: 'lg:col-span-3',
    4: 'lg:col-span-4'
  };

  return `${spanClassMap[mobileSpan] || 'col-span-1'} ${desktopSpanClassMap[desktopSpan] || 'lg:col-span-1'}`;
};

const getRowSpanClass = (rowSpan) => {
  const normalized = Math.max(1, Math.min(4, rowSpan || 1));
  const rowClassMap = {
    1: 'row-span-1',
    2: 'row-span-2',
    3: 'row-span-3',
    4: 'row-span-4'
  };

  return rowClassMap[normalized] || 'row-span-1';
};

const renderLinkedImage = ({ imageUrl, imageAlt, linkUrl, openInNewTab, className, style }) => {
  if (!imageUrl) return null;

  const imageNode = (
    <img
      src={resolveMediaUrl(imageUrl)}
      alt={imageAlt || ''}
      className={className}
      style={style}
      loading="lazy"
    />
  );

  if (!linkUrl) return imageNode;

  return (
    <a
      href={normalizeLinkUrl(linkUrl)}
      target={openInNewTab ? '_blank' : '_self'}
      rel={openInNewTab ? 'noopener noreferrer' : undefined}
      className="block"
    >
      {imageNode}
    </a>
  );
};

const MediaTextBlock = ({ block }) => {
  const isVertical = block.imagePosition === 'top' || block.imagePosition === 'bottom';
  const directionClass = isVertical
    ? (block.imagePosition === 'bottom' ? 'flex-col-reverse' : 'flex-col')
    : (block.imagePosition === 'left' ? 'lg:flex-row-reverse' : 'lg:flex-row');
  const imageContainerStyle = isVertical
    ? { width: '100%', maxWidth: `${block.imageMaxWidthPx}px` }
    : { width: `${block.imageWidthPercent}%`, maxWidth: `${block.imageMaxWidthPx}px` };

  return (
    <section className={`mx-auto flex max-w-6xl gap-6 ${directionClass}`}>
      <div
        className={`min-w-0 flex-1 rounded-3xl border border-gray-200 bg-white/90 p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900/80 ${getTextAlignClass(block.textAlign)}`}
      >
        <div
          className="prose max-w-none prose-headings:font-black prose-p:text-gray-700 dark:prose-invert"
          dangerouslySetInnerHTML={{ __html: block.content || '' }}
        />
      </div>

      {block.imageUrl ? (
        <div
          className={`shrink-0 self-start ${isVertical ? 'mx-auto w-full' : 'w-full lg:w-auto'}`}
          style={imageContainerStyle}
        >
          {renderLinkedImage({
            imageUrl: block.imageUrl,
            imageAlt: block.imageAlt,
            linkUrl: block.linkUrl,
            openInNewTab: block.openInNewTab,
            className: 'w-full rounded-3xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900',
            style: {
              maxHeight: `${block.imageHeightPx}px`,
              width: '100%',
              height: 'auto',
              objectFit: block.objectFit || 'contain',
              objectPosition: 'center'
            }
          })}
        </div>
      ) : null}
    </section>
  );
};

const GalleryBlock = ({ block }) => (
  <section className={`mx-auto space-y-4 ${block.images.length === 1 ? 'max-w-none' : 'max-w-6xl'}`}>
    {block.title ? (
      <div className="text-center">
        <h2 className="text-2xl font-black text-gray-900 dark:text-gray-100">{block.title}</h2>
      </div>
    ) : null}

    <div
      className={`grid ${getGalleryColumnsClass(block.columnsMobile, block.columnsDesktop)}`}
      style={{
        gap: `${block.gapPx}px`
      }}
    >
      {block.images.map((image) => (
        <div
          key={image.id}
          className={`overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900 ${
            block.images.length === 1
              ? 'mx-auto w-full'
              : `${getColumnSpanClass(block.columnsMobile, block.columnsDesktop, image.columnSpan)} ${getRowSpanClass(image.rowSpan)}`
          }`}
          style={block.images.length === 1 ? { maxWidth: `${image.maxWidthPx}px` } : undefined}
        >
          {renderLinkedImage({
            imageUrl: image.url,
            imageAlt: image.alt,
            linkUrl: image.linkUrl,
            openInNewTab: image.openInNewTab,
            className: 'mx-auto block w-full bg-white',
            style: {
              maxWidth: `${image.maxWidthPx}px`,
              maxHeight: `${image.maxHeightPx}px`,
              width: '100%',
              height: 'auto',
              objectFit: image.objectFit || 'contain',
              objectPosition: 'center'
            }
          })}
          {image.caption ? (
            <div className="border-t border-gray-100 px-4 py-3 text-sm text-gray-600 dark:border-gray-800 dark:text-gray-300">
              {image.caption}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  </section>
);

const RichTextBlock = ({ block }) => (
  <section className={`mx-auto ${getMaxWidthClass(block.maxWidth)} ${getTextAlignClass(block.textAlign)}`}>
    <div
      className="prose max-w-none prose-headings:font-black prose-p:text-gray-700 prose-a:text-theme-primary dark:prose-invert"
      dangerouslySetInnerHTML={{ __html: block.content || '' }}
    />
  </section>
);

const CustomPageRenderer = ({ page }) => {
  const normalizedPage = normalizeCustomPage(page);

  return (
    <div className="space-y-10">
      {normalizedPage.description ? (
        <div className="mx-auto max-w-4xl text-center">
          <p className="text-lg text-gray-600 dark:text-gray-300">{normalizedPage.description}</p>
        </div>
      ) : null}

      {normalizedPage.blocks.map((block) => {
        if (block.type === 'mediaText') {
          return <MediaTextBlock key={block.id} block={block} />;
        }
        if (block.type === 'gallery') {
          return <GalleryBlock key={block.id} block={block} />;
        }
        return <RichTextBlock key={block.id} block={block} />;
      })}
    </div>
  );
};

export default CustomPageRenderer;
