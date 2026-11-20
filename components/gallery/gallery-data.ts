// Placeholder Drive images and helpers for the gallery until real Google Drive data is connected.

export type ImageFormat = "jpeg" | "png" | "webp";
export type ImageStatus = "compressed" | "duplicate";

export type GalleryImage = {
  id: string;
  fileName: string;
  sizeMegabytes: number;
  format: ImageFormat;
  isScreenshot: boolean;
  status?: ImageStatus;
  thumbnailUrl: string;
};

export type FilterId = "all" | ImageFormat | "screenshots";
export type SortOrder = "largest" | "smallest" | "name";

export const LARGE_IMAGE_THRESHOLD_MEGABYTES = 10;
export const MIN_THUMBNAIL_SIZE_PIXELS = 160;
export const MAX_THUMBNAIL_SIZE_PIXELS = 320;
export const DEFAULT_THUMBNAIL_SIZE_PIXELS = 200;
// Share of an image's size that compression is expected to remove.
export const EXPECTED_SAVINGS_RATIO = 0.84;

export const driveStorage = {
  usedGigabytes: 13.6,
  totalGigabytes: 15,
  usedPercent: 91,
};

export const FILTER_OPTIONS: { id: FilterId; label: string }[] = [
  { id: "all", label: "All" },
  { id: "jpeg", label: "JPEG" },
  { id: "png", label: "PNG" },
  { id: "webp", label: "WebP" },
  { id: "screenshots", label: "Screenshots" },
];

export const SORT_OPTIONS: { id: SortOrder; label: string }[] = [
  { id: "largest", label: "Largest first" },
  { id: "smallest", label: "Smallest first" },
  { id: "name", label: "Name A–Z" },
];

// Images that start out selected so the selection dock is visible on first load.
export const INITIALLY_SELECTED_IDS = [
  "shells-sand-coast",
  "summer-picnic-lawn",
  "airplane-golden-horizon",
  "espresso-editorial-magazine",
];

const THUMBNAIL_BASE_URL = "https://lh3.googleusercontent.com/aida-public/";

export const galleryImages: GalleryImage[] = [
  {
    id: "shells-sand-coast",
    fileName: "Shells_Sand_Coast.jpg",
    sizeMegabytes: 18.4,
    format: "jpeg",
    isScreenshot: false,
    thumbnailUrl:
      THUMBNAIL_BASE_URL +
      "AB6AXuCXxfVDbk6ln2GYlg0u5KWN3hislS4Pg3QUyzjIQekfYcSaojkB3AmVXTM7jZ4JTn0RByCIg9zBZgmkmB87r1TnR6w9IPPCm3GZd2w0rNeCyW3idXXEvEAksN0UjrPqodBiG3iFydRfcOdXNS2VVCsG9N5S7FRydLNehPuC5gAxGwTEU_4mXcEXy31Q7FN6CiRgBLbhje6MOV7tFLRvHx7-IB9Utfhv7UCZocvDjI7r8SiUY4Gj-tki",
  },
  {
    id: "summer-picnic-lawn",
    fileName: "Summer_Picnic_Lawn.jpg",
    sizeMegabytes: 24.2,
    format: "jpeg",
    isScreenshot: false,
    status: "compressed",
    thumbnailUrl:
      THUMBNAIL_BASE_URL +
      "AB6AXuAoLqqzZwbNyaLfxlHp01PqoVZy5Dyy84O5d4rGep9Pr84GQzolEYG-BeVLqPifruCTLTlIW5dKLcHozUW7Go6hN7Y7dPa-BaPrcZ8kme7VI41lHZWMNWy8bBIG0AvUKFTXN3a-XoDLCGL4gf7NxrEYeqNwnXkxfroYq5lDRdXAQKO5tiKrK7i5tHvNK_PTo9MSXluiieK26ivlulEGtBsigMFU_kaSt986XBxdWBmC_CexbgVEL8M_",
  },
  {
    id: "granola-breakfast-bowl",
    fileName: "Granola_Breakfast_Bowl.jpg",
    sizeMegabytes: 9.8,
    format: "jpeg",
    isScreenshot: false,
    thumbnailUrl:
      THUMBNAIL_BASE_URL +
      "AB6AXuBD8k8-U2pRu43PgUFxNLoq3BN7niN0PXvwKE40-8DmG-0HMAZfNYjOyxgVrCp7F2zty_j4NvWnCtjPK4s0HdW3SIMiOoPrLdeKF3-j9D3At4R6tjKoU6zALpqNS8PQlmF0QpwvIrf0lK5d8hwtnSo01XHoLbT5JKd32piQp39Dt7-Z0h8yl_NkRW9-Vxen4Fy9Ml_otywAQp6ufW55YCDLZHnBJljZiwLz2fHhY6ozWVtI4Pb0SLWE",
  },
  {
    id: "airplane-golden-horizon",
    fileName: "Airplane_Golden_Horizon.jpg",
    sizeMegabytes: 12.1,
    format: "jpeg",
    isScreenshot: false,
    status: "duplicate",
    thumbnailUrl:
      THUMBNAIL_BASE_URL +
      "AB6AXuB1mwnWgQxvTnGtSOQUhXt5xMpjdvVLFJicWik_ztcBL1C3JHR952V4zxnZihLkl0j2j6M7wQBVvaYjeg9XA10yyS_WqbzYMXZ3S5EXOzh1zA1w0eSpungrQN2e4CCGzQtADJNQk3pmCFxuPfSx7pSeWemoP0KmQ2_h6_M6tc7OmYpD71LDYSTv88QHzTgCA6drbkxMw5lbDff0eKHTSsf4-voWMU4LAqMY6PmefBofxbwbrTKSM3SP",
  },
  {
    id: "table-roses-evening",
    fileName: "Table_Roses_Evening.png",
    sizeMegabytes: 15.4,
    format: "png",
    isScreenshot: false,
    thumbnailUrl:
      THUMBNAIL_BASE_URL +
      "AB6AXuC2egSLuMSZjLUwvnMRMttdiv_MzqS5ppAJ2cDhkIkc32N_ifcsYdAsy-m7VpwoDR22SptPEbr1IS-mh5WeeIpy8M_k7lr6M_cHwOneObS_826IdkAUPAEqG5tXhwDaFUP4ae4qvKGVl6swT46lYem0sDAMru-abk_nV18YGG6LIRIovy7xvUYNNhAR4Bbb_N1xRIhv3nvs8f9YItRPl_xP4njT9hWH6UhoVNykFhf-4KJ2yul9vRMf",
  },
  {
    id: "espresso-editorial-magazine",
    fileName: "Espresso_Editorial_Magazine.jpg",
    sizeMegabytes: 21.6,
    format: "jpeg",
    isScreenshot: false,
    thumbnailUrl:
      THUMBNAIL_BASE_URL +
      "AB6AXuDszmFoUbGIWXwGeFlvUreAAa4jEe84DSZ2g3eps4cEcQpkvoHk1ia9Hcr9msdLVpct9TJfrNJy15MzpoWTgE9VFepl3sfpYiAc0wbs4LkastcRtKV5bpLnXkBjtx0NS_mDOqETcx40IEE6T6IfTRmmfrfFrfntc8PVM2QT3SyBzaUxXnp-i9CHuL6lZnIaSE6524vZCFbnKE1PcV4uoZUFGheK8TtRsZ9zPhnx8NnKjyEAC4g_0c2P",
  },
  {
    id: "sunlight-botanical-shadows",
    fileName: "Sunlight_Botanical_Shadows.jpg",
    sizeMegabytes: 8.4,
    format: "jpeg",
    isScreenshot: false,
    thumbnailUrl:
      THUMBNAIL_BASE_URL +
      "AB6AXuC28jB_ykGuEOi9Hb11OytHGqU2Hj_Cyo_Ihs_AwKi_7oGzIJHEqss3mh0I3jGp_fFma5siVq63zxLhvGPx4oJPCCEMRp7o6cRJ7c8EqcjXg6ciwSCL9W7hwu9MXopb760jOVAh3IwrhMeOUdmdcMEuFtZGVI83oA6rNAvhk7M4EMJQSyLvGfuLJ4_1vc20fE5elqQZgJZHvUAOAjg3JG07Bt4fy9vgG0qVs04_RQH_fRky5eWaNwXI",
  },
  {
    id: "coffee-nyt-morning",
    fileName: "Coffee_NYT_Morning.png",
    sizeMegabytes: 18.9,
    format: "png",
    isScreenshot: true,
    thumbnailUrl:
      THUMBNAIL_BASE_URL +
      "AB6AXuDGbax4yuuy_lTIQETtJLK5lq_ZxAuT2hWGq0MnGDupBX9BvgSQheX0rYvHZQ-VdOyXNYNZc8mgQP59F0M_qiJErrPdQdPHXFEocFQPtR_LXUaEPVPDfXRAysLj8wpgT9IE27kQD4FTeVDH6bMaFQSN22B_QEEwmb85exKJEnMwetf4H_l2x_kO8ZOX6bM4R9I5KsWdTPH_dcJ74Ck4CnpTgzRHq3Mr8KZz1eNh61XIcVhGbolFijGp",
  },
  {
    id: "autumn-reading-park",
    fileName: "Autumn_Reading_Park.webp",
    sizeMegabytes: 16.7,
    format: "webp",
    isScreenshot: false,
    status: "compressed",
    thumbnailUrl:
      THUMBNAIL_BASE_URL +
      "AB6AXuAyrLl4B-KHeXW5dWGc3I4MEgwlEGsuIYByw7edWgUfYpSCpXAd2zMR3b3eBx9WDOr2tDnIiVvBz16aB7ueod0Ah_s_I1EEH4g1ySR-IHqkBcQyvd0jk5UP-jpmkmcp-z4FV5xOCFil90OYI4u2OcsqicisgTwSfGrVqPW8nzLykLSQHrnFfJnZET0z6eaiSGaJ5de_sFF7RvNYxmor2iRd9fC-ZU9YYs-KfGVCg0p4fZcLpPIUVDWO",
  },
  {
    id: "fresh-bouquet-newspaper",
    fileName: "Fresh_Bouquet_Newspaper.png",
    sizeMegabytes: 14.3,
    format: "png",
    isScreenshot: true,
    thumbnailUrl:
      THUMBNAIL_BASE_URL +
      "AB6AXuDMfNARQe7irE0fXB4xs-IasAlq1KYwfV5CDDPpt876NBmuDmS0hRjRNMwcsxLFmmZ_2biZfx0noAwW8s5BjhlFTtfhr4__NiQ4dTaKCXNfmRlPsZmoLE9owjakBR0e9ZSW3FdV6vtFIRPi33MnjDFuUze78uEeZlS28nrbTZ4XkN9cGFkgwNaEpnquoO3Jsjj0PxIgofPVKsaUdbLr6thtWxy89MepHWBPGnWy2nnO3dKsPK-kNZ5o",
  },
];

// Formats a size in megabytes for display, e.g. "18.4 MB".
export function formatMegabytes(megabytes: number) {
  return `${megabytes.toFixed(1)} MB`;
}

// Keeps only the images that match the active filter chip and the search text.
export function filterImages(
  images: GalleryImage[],
  filterId: FilterId,
  searchQuery: string,
) {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return images.filter((image) => {
    const matchesFilter =
      filterId === "all" ||
      (filterId === "screenshots" ? image.isScreenshot : image.format === filterId);
    const matchesSearch = image.fileName.toLowerCase().includes(normalizedQuery);
    return matchesFilter && matchesSearch;
  });
}

// Returns a new list ordered by size or name.
export function sortImages(images: GalleryImage[], sortOrder: SortOrder) {
  const sortedImages = [...images];

  if (sortOrder === "largest") {
    sortedImages.sort((a, b) => b.sizeMegabytes - a.sizeMegabytes);
  } else if (sortOrder === "smallest") {
    sortedImages.sort((a, b) => a.sizeMegabytes - b.sizeMegabytes);
  } else {
    sortedImages.sort((a, b) => a.fileName.localeCompare(b.fileName));
  }

  return sortedImages;
}

// Tells whether an image is big enough to be worth compressing.
export function isLargeImage(image: GalleryImage) {
  return image.sizeMegabytes > LARGE_IMAGE_THRESHOLD_MEGABYTES;
}
