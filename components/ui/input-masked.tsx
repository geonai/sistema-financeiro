'use client'

import * as React from 'react'
import { Input } from '@/components/ui/input'
import { maskCNPJ, maskCPF, maskPhone, maskCEP, maskCurrency, unmask } from '@/lib/mask-utils'

interface InputMaskedProps extends Omit<React.ComponentProps<'input'>, 'onChange' | 'value'> {
  mask?: 'cnpj' | 'cpf' | 'phone' | 'cep' | 'currency'
  value?: string
  onChange?: (value: string, unmasked: string) => void
  unmaskOnChange?: boolean // Se true, onChange recebe valor sem máscara
}

export const InputMasked = React.forwardRef<HTMLInputElement, InputMaskedProps>(
  ({ mask, value = '', onChange, unmaskOnChange = false, ...props }, ref) => {
    const [displayValue, setDisplayValue] = React.useState(value)

    React.useEffect(() => {
      if (mask) {
        let masked = value
        switch (mask) {
          case 'cnpj':
            masked = maskCNPJ(value)
            break
          case 'cpf':
            masked = maskCPF(value)
            break
          case 'phone':
            masked = maskPhone(value)
            break
          case 'cep':
            masked = maskCEP(value)
            break
          case 'currency':
            masked = maskCurrency(value)
            break
        }
        setDisplayValue(masked)
      } else {
        setDisplayValue(value)
      }
    }, [value, mask])

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const inputValue = e.target.value

      let processedValue = inputValue
      let unmaskedValue = unmask(inputValue)

      if (mask) {
        switch (mask) {
          case 'cnpj':
            processedValue = maskCNPJ(inputValue)
            break
          case 'cpf':
            processedValue = maskCPF(inputValue)
            break
          case 'phone':
            processedValue = maskPhone(inputValue)
            break
          case 'cep':
            processedValue = maskCEP(inputValue)
            break
          case 'currency':
            processedValue = maskCurrency(inputValue)
            unmaskedValue = unmask(processedValue)
            break
        }
      }

      setDisplayValue(processedValue)

      if (onChange) {
        onChange(unmaskOnChange ? unmaskedValue : processedValue, unmaskedValue)
      }
    }

    return (
      <Input
        {...props}
        ref={ref}
        value={displayValue}
        onChange={handleChange}
      />
    )
  }
)

InputMasked.displayName = 'InputMasked'

