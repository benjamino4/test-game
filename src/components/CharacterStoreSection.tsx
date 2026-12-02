import React, { useRef, useState } from 'react';
import { Check, Coins, ImagePlus, Plus, Trash2, Upload } from 'lucide-react';
import { CharacterCard } from './CharacterCard';
import {
  CHARACTER_CATALOG,
  CHARACTER_STORE_PRICE,
  CHARACTER_VARIANT_STYLES,
  CUSTOM_CHARACTER_PRICE,
  DEFAULT_VARIANT_BY_TYPE,
  STAT_PRESETS_BY_TYPE,
} from '../data/characters';
import {
  Character,
  CharacterCardVariant,
  PlayerStats,
  PrimaryType,
} from '../types';
import {
  CustomCharacterInput,
  isValidImageSource,
} from '../utils/characterStore';

interface CharacterStoreSectionProps {
  coins: number;
  playerLevel: number;
  ownedIds: string[];
  customCharacters: Character[];
  activeCharacterId: string;
  showCatalog?: boolean;
  showCustomForge?: boolean;
  onPurchaseCharacter: (characterId: string) => { ok: boolean; message: string };
  onEquipCharacter: (characterId: string) => void;
  onCreateCustomCharacter: (
    input: CustomCharacterInput
  ) => { ok: boolean; message: string };
}

const PRIMARY_TYPES: PrimaryType[] = ['STR', 'AGI', 'WIS', 'VIT', 'CHA', 'LUK'];
const VARIANT_KEYS: CharacterCardVariant[] = [
  'obsidian',
  'crimson',
  'azure',
  'violet',
  'emerald',
  'solar',
  'rose',
  'prismatic',
];

async function compressImageFileToDataUrl(file: File): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read selected image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  if (typeof document === 'undefined') return rawDataUrl;

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 480;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
      const targetW = Math.max(1, Math.round(img.width * scale));
      const targetH = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);
      resolve(canvas.toDataURL('image/jpeg', 0.86));
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

export const CharacterStoreSection: React.FC<CharacterStoreSectionProps> = ({
  coins,
  playerLevel,
  ownedIds,
  customCharacters,
  activeCharacterId,
  showCatalog = true,
  showCustomForge = true,
  onPurchaseCharacter,
  onEquipCharacter,
  onCreateCustomCharacter,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [storeNotice, setStoreNotice] = useState<string | null>(null);
  const [inspectChar, setInspectChar] = useState<Character | null>(null);

  // Custom Character Card Builder State
  const [customName, setCustomName] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [customPrimaryType, setCustomPrimaryType] = useState<PrimaryType>('STR');
  const [customVariant, setCustomVariant] =
    useState<CharacterCardVariant>('crimson');
  const [customStats, setCustomStats] = useState<PlayerStats>(
    STAT_PRESETS_BY_TYPE.STR
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [isProcessingUpload, setIsProcessingUpload] = useState(false);

  const handlePrimaryTypeSelect = (nextType: PrimaryType) => {
    setCustomPrimaryType(nextType);
    setCustomStats(STAT_PRESETS_BY_TYPE[nextType]);
    setCustomVariant(DEFAULT_VARIANT_BY_TYPE[nextType]);
  };

  const handleStatChange = (statKey: keyof PlayerStats, rawVal: string) => {
    const parsed = Number(rawVal);
    const safeVal = Number.isFinite(parsed)
      ? Math.max(40, Math.min(99, Math.round(parsed)))
      : 75;
    setCustomStats((prev) => ({
      ...prev,
      [statKey]: safeVal,
    }));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Please select a valid PNG, JPG, or WebP image file.');
      return;
    }

    setFormError(null);
    setIsProcessingUpload(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      setCustomImageUrl(dataUrl);
      setUploadedFileName(file.name);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to load selected image.'
      );
    } finally {
      setIsProcessingUpload(false);
      e.target.value = '';
    }
  };

  const handleBuyCatalog = (char: Character) => {
    const result = onPurchaseCharacter(char.id);
    setStoreNotice(result.message);
  };

  const handleSubmitCustomCard = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!customName.trim()) {
      setFormError('Enter a Character Name for your custom card.');
      return;
    }
    if (!isValidImageSource(customImageUrl)) {
      setFormError('Upload an image or paste a valid image URL first.');
      return;
    }

    const result = onCreateCustomCharacter({
      name: customName,
      title: customTitle,
      imageUrl: customImageUrl,
      primaryType: customPrimaryType,
      variant: customVariant,
      stats: customStats,
    });

    if (!result.ok) {
      setFormError(result.message);
      return;
    }

    setStoreNotice(result.message);
    setCustomName('');
    setCustomTitle('');
    setCustomImageUrl('');
    setUploadedFileName(null);
  };

  const previewCharacter: Character = {
    id: 'preview-custom-card',
    name: customName.trim() || 'Your Custom Hero',
    title: customTitle.trim() || 'Custom Contender',
    level: Math.max(1, playerLevel),
    primaryType: customPrimaryType,
    variant: customVariant,
    stats: customStats,
    currentVit: customStats.vit,
    maxVit: customStats.vit,
    imageUrl: isValidImageSource(customImageUrl) ? customImageUrl : undefined,
    isCustom: true,
  };

  const allDisplayCharacters: Character[] = [
    ...customCharacters,
    ...CHARACTER_CATALOG,
  ];

  return (
    <div className="space-y-5">
      {storeNotice && (
        <div
          role="status"
          className="rounded-xl bg-white/10 border border-white/20 px-3 py-2 text-[11px] font-semibold text-emerald-300"
        >
          {storeNotice}
        </div>
      )}

      {/* CHARACTER CARDS ROSTER (10 COINS EACH) */}
      {showCatalog && (
        <section aria-label="Character Cards Store" className="space-y-3">
          <div className="flex items-baseline justify-between gap-2 px-1">
            <div>
              <h2 className="text-xs font-black tracking-[0.2em] uppercase text-white/85">
                Character Cards
              </h2>
              <p className="text-[11px] text-white/55">
                {allDisplayCharacters.length} Contenders · {CHARACTER_STORE_PRICE}{' '}
                Coins each
              </p>
            </div>
            <span className="text-[11px] font-bold text-amber-300 tabular-nums whitespace-nowrap">
              {ownedIds.length + customCharacters.length} Owned
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {allDisplayCharacters.map((char) => {
              const isOwned =
                Boolean(char.isCustom) || ownedIds.includes(char.id);
              const isEquipped = activeCharacterId === char.id;
              const price = char.price ?? CHARACTER_STORE_PRICE;
              const canAfford = coins >= price;
              const variantLabel =
                CHARACTER_VARIANT_STYLES[
                  char.variant ?? DEFAULT_VARIANT_BY_TYPE[char.primaryType]
                ].label;

              return (
                <div
                  key={char.id}
                  className="rounded-2xl bg-white/[0.06] border border-white/15 p-2.5 flex flex-col items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => setInspectChar(char)}
                    aria-label={`Inspect ${char.name}`}
                    className="w-[108px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded-lg"
                  >
                    <CharacterCard character={char} />
                  </button>

                  <div className="w-full text-center space-y-0.5">
                    <p className="text-xs font-bold text-white truncate">
                      {char.name}
                    </p>
                    <p className="text-[10px] text-white/55 truncate">
                      {char.primaryType} · {char.isCustom ? 'Custom' : variantLabel}
                    </p>
                  </div>

                  {isEquipped ? (
                    <button
                      type="button"
                      disabled
                      className="w-full min-h-[34px] rounded-full bg-emerald-400/20 border border-emerald-400/50 text-emerald-200 text-[11px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Equipped</span>
                    </button>
                  ) : isOwned ? (
                    <button
                      type="button"
                      onClick={() => {
                        onEquipCharacter(char.id);
                        setStoreNotice(`${char.name} equipped as active contender.`);
                      }}
                      className="w-full min-h-[34px] rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Equip
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => handleBuyCatalog(char)}
                      aria-label={`Buy ${char.name} for ${price} coins`}
                      className={`w-full min-h-[34px] rounded-full text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                        canAfford
                          ? 'bg-white text-black hover:bg-zinc-200 cursor-pointer'
                          : 'bg-white/10 border border-white/15 text-white/45 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
                      <span>Buy · {price}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* CUSTOM CHARACTER CARD FORGE (10 COINS) */}
      {showCustomForge && (
        <section
          aria-label="Custom Character Card Forge"
          className="rounded-3xl bg-white/[0.06] border border-white/20 p-4 space-y-4"
        >
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h2 className="text-xs font-black tracking-[0.2em] uppercase text-white">
                Custom Character Card
              </h2>
              <p className="text-[11px] text-white/60 mt-0.5">
                Upload your own artwork, frame aura &amp; stats
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-black italic text-amber-300 tabular-nums shrink-0">
              <Coins className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              {CUSTOM_CHARACTER_PRICE} Coins
            </span>
          </div>

          {/* Live Interactive Preview */}
          <div className="flex flex-col items-center py-1">
            <div className="w-[144px]">
              <CharacterCard character={previewCharacter} />
            </div>
            <span className="mt-1.5 text-[10px] text-white/50">
              Live Card Preview
            </span>
          </div>

          <form onSubmit={handleSubmitCustomCard} className="space-y-3">
            {/* Image Input: Upload or Paste URL */}
            <div className="space-y-1.5">
              <label
                htmlFor="custom-char-url"
                className="block text-[11px] font-semibold text-white/80"
              >
                Character Portrait Image
              </label>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  aria-label="Upload custom character image file"
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isProcessingUpload}
                  className="shrink-0 min-h-[40px] px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isProcessingUpload ? 'Loading...' : 'Upload Image'}</span>
                </button>
                <input
                  id="custom-char-url"
                  type="text"
                  value={uploadedFileName ? '' : customImageUrl}
                  onChange={(e) => {
                    setFormError(null);
                    setUploadedFileName(null);
                    setCustomImageUrl(e.target.value);
                  }}
                  placeholder={
                    uploadedFileName
                      ? `Uploaded: ${uploadedFileName}`
                      : 'Or paste image URL (https://...)'
                  }
                  className="flex-1 min-w-0 min-h-[40px] rounded-xl bg-black/60 border border-white/20 px-3 text-xs text-white placeholder:text-white/55 focus:outline-none focus:border-white"
                />
                {customImageUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomImageUrl('');
                      setUploadedFileName(null);
                    }}
                    aria-label="Clear custom image"
                    className="shrink-0 w-9 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-white/70 hover:text-white cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {/* Name & Title */}
            <div className="grid grid-cols-1 gap-2.5">
              <div>
                <label
                  htmlFor="custom-char-name"
                  className="block text-[11px] font-semibold text-white/80 mb-1"
                >
                  Character Name
                </label>
                <input
                  id="custom-char-name"
                  type="text"
                  maxLength={24}
                  value={customName}
                  onChange={(e) => {
                    setFormError(null);
                    setCustomName(e.target.value);
                  }}
                  placeholder="e.g. Eclipse Ronin"
                  className="w-full min-h-[40px] rounded-xl bg-black/60 border border-white/20 px-3 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-white"
                />
              </div>

              <div>
                <label
                  htmlFor="custom-char-title"
                  className="block text-[11px] font-semibold text-white/80 mb-1"
                >
                  Card Title (Optional)
                </label>
                <input
                  id="custom-char-title"
                  type="text"
                  maxLength={36}
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="e.g. Wanderer of the Seventh Tide"
                  className="w-full min-h-[40px] rounded-xl bg-black/60 border border-white/20 px-3 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-white"
                />
              </div>
            </div>

            {/* Primary Attribute */}
            <div>
              <span className="block text-[11px] font-semibold text-white/80 mb-1.5">
                Primary Attribute
              </span>
              <div className="grid grid-cols-6 gap-1">
                {PRIMARY_TYPES.map((type) => {
                  const active = customPrimaryType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => handlePrimaryTypeSelect(type)}
                      className={`min-h-[34px] rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-white text-black'
                          : 'bg-black/50 border border-white/15 text-white/75 hover:text-white'
                      }`}
                    >
                      {type}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Unique Frame Aura Style */}
            <div>
              <span className="block text-[11px] font-semibold text-white/80 mb-1.5">
                Card Finish &amp; Aura
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {VARIANT_KEYS.map((key) => {
                  const cfg = CHARACTER_VARIANT_STYLES[key];
                  const active = customVariant === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCustomVariant(key)}
                      className={`min-h-[32px] px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-white text-black'
                          : 'bg-black/50 border border-white/15 text-white/75 hover:text-white'
                      }`}
                    >
                      {cfg.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Combat Stats */}
            <div>
              <span className="block text-[11px] font-semibold text-white/80 mb-1.5">
                Custom Card Stats (40–99)
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(['str', 'agi', 'wis', 'vit', 'cha', 'luk'] as const).map(
                  (statKey) => (
                    <label
                      key={statKey}
                      className="flex items-center justify-between gap-1.5 rounded-lg bg-black/50 border border-white/15 px-2.5 py-1.5"
                    >
                      <span className="text-[10px] font-bold uppercase text-white/65">
                        {statKey}
                      </span>
                      <input
                        type="number"
                        min={40}
                        max={99}
                        value={customStats[statKey]}
                        onChange={(e) =>
                          handleStatChange(statKey, e.target.value)
                        }
                        aria-label={`Custom ${statKey.toUpperCase()} stat`}
                        className="w-11 bg-transparent text-right text-xs font-extrabold italic tabular-nums text-white focus:outline-none"
                      />
                    </label>
                  )
                )}
              </div>
            </div>

            {formError && (
              <p
                role="alert"
                className="text-xs font-semibold text-red-400"
              >
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={coins < CUSTOM_CHARACTER_PRICE}
              className={`w-full min-h-[44px] rounded-full text-xs font-black uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                coins >= CUSTOM_CHARACTER_PRICE
                  ? 'bg-white text-black hover:bg-zinc-200 cursor-pointer'
                  : 'bg-white/10 border border-white/20 text-white/45 cursor-not-allowed'
              }`}
            >
              {isValidImageSource(customImageUrl) ? (
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <ImagePlus className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>Create Custom Card · {CUSTOM_CHARACTER_PRICE} Coins</span>
            </button>
          </form>
        </section>
      )}

      {/* Character Card Inspect Sub-Modal */}
      {inspectChar && (
        <div
          className="fixed inset-0 z-[130] bg-black/85 backdrop-blur-md flex items-center justify-center px-4 py-6"
          onClick={() => setInspectChar(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[348px] rounded-3xl bg-zinc-950/95 border border-white/25 p-5 text-white flex flex-col items-center gap-3 shadow-2xl"
          >
            <div className="w-[210px]">
              <CharacterCard character={inspectChar} />
            </div>
            <div className="w-full text-center space-y-1">
              <h3 className="font-crest text-lg font-extrabold uppercase tracking-wider text-white">
                {inspectChar.name}
              </h3>
              <p className="text-[11px] font-semibold text-white/60">
                {inspectChar.title || 'Contender'} · {inspectChar.primaryType}
              </p>
              {inspectChar.lore && (
                <p className="text-xs text-white/75 leading-relaxed pt-1">
                  {inspectChar.lore}
                </p>
              )}
            </div>
            <div className="w-full flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setInspectChar(null)}
                className="flex-1 min-h-[40px] rounded-full bg-white/10 border border-white/20 text-xs font-bold text-white hover:bg-white/20 cursor-pointer"
              >
                Close
              </button>
              {activeCharacterId === inspectChar.id ? (
                <button
                  type="button"
                  disabled
                  className="flex-1 min-h-[40px] rounded-full bg-emerald-400/20 border border-emerald-400/40 text-xs font-bold text-emerald-200"
                >
                  Equipped
                </button>
              ) : Boolean(inspectChar.isCustom) ||
                ownedIds.includes(inspectChar.id) ? (
                <button
                  type="button"
                  onClick={() => {
                    onEquipCharacter(inspectChar.id);
                    setStoreNotice(`${inspectChar.name} equipped.`);
                    setInspectChar(null);
                  }}
                  className="flex-1 min-h-[40px] rounded-full bg-white text-black text-xs font-bold hover:bg-zinc-200 cursor-pointer"
                >
                  Equip
                </button>
              ) : (
                <button
                  type="button"
                  disabled={coins < (inspectChar.price ?? CHARACTER_STORE_PRICE)}
                  onClick={() => {
                    handleBuyCatalog(inspectChar);
                    setInspectChar(null);
                  }}
                  className="flex-1 min-h-[40px] rounded-full bg-white text-black text-xs font-bold hover:bg-zinc-200 disabled:opacity-40 cursor-pointer"
                >
                  Buy · {inspectChar.price ?? CHARACTER_STORE_PRICE} Coins
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
