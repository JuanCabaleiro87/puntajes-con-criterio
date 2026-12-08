'use client';

import { useId } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { FieldError, FieldLegend, FieldSet } from '@/components/ui/field';

interface Option {
  id: number;
  name: string;
}

interface OptionCheckboxesProps {
  legend: string;
  options: Option[] | undefined;
  value: number[];
  onChange: (value: number[]) => void;
  error?: string;
}

/** Una grilla de casillas para elegir varios géneros o plataformas. */
export function OptionCheckboxes({
  legend,
  options,
  value,
  onChange,
  error,
}: OptionCheckboxesProps) {
  const idPrefix = useId();

  const toggle = (id: number, checked: boolean) =>
    onChange(checked ? [...value, id] : value.filter((selected) => selected !== id));

  return (
    <FieldSet data-invalid={!!error}>
      <FieldLegend variant="label">{legend}</FieldLegend>
      {options ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
          {options.map((option) => {
            const id = `${idPrefix}-${option.id}`;
            return (
              <label key={option.id} htmlFor={id} className="flex items-center gap-2 text-sm">
                <Checkbox
                  id={id}
                  checked={value.includes(option.id)}
                  onCheckedChange={(checked) => toggle(option.id, checked)}
                />
                {option.name}
              </label>
            );
          })}
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">Cargando…</p>
      )}
      <FieldError>{error}</FieldError>
    </FieldSet>
  );
}
