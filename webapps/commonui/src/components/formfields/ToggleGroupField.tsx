import { useField } from 'formik';
import { cn } from '../../utils';
import { ToggleGroup, ToggleGroupItem } from '../ui/toggle-group';
import FormField from './FormField';

type ToggleGroupFieldOption = {
  value: string;
  label: string;
  ariaLabel?: string;
  className?: string;
};

export function ToggleGroupField({
  name,
  label,
  options,
  className,
  itemClassName
}: {
  name: string;
  label: string;
  options: ToggleGroupFieldOption[];
  className?: string;
  itemClassName?: string;
}) {
  const [field] = useField(name);

  return (
    <FormField name={name} label={label}>
      <ToggleGroup
        type="single"
        variant="default"
        size="sm"
        aria-label={label}
        value={field.value}
        onValueChange={(value: string) => {
          if (value) {
            field.onChange({ target: { name, value } });
          }
        }}
        className={className}
      >
        {options.map((option) => (
          <ToggleGroupItem
            key={option.value}
            value={option.value}
            aria-label={option.ariaLabel ?? option.label}
            className={cn(itemClassName, option.className)}
          >
            {option.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </FormField>
  );
}
