import { render } from '@testing-library/react'
import { expect, it } from 'vitest'
import { PixelGroup, PixelSprite } from '../PixelSprite'

it('batches separated runs by color without filling transparent pixels', () => {
  const { getByRole } = render(<PixelSprite sprite={['gg.g', '.o.g']} title="Sample" />)
  const sprite = getByRole('img', { name: 'Sample' })
  expect(sprite).toHaveAttribute('viewBox', '0 0 4 2')
  expect(sprite.querySelectorAll('path')).toHaveLength(2)
  expect(sprite.querySelector('.px-g')).toHaveAttribute('d', 'M0 0H2v1H0ZM3 0H4v1H3ZM3 1H4v1H3Z')
  expect(sprite.querySelector('.px-o')).toHaveAttribute('d', 'M1 1H2v1H1Z')
})

it('keeps sprite placement separate from animation transforms', () => {
  const { container } = render(<svg>
    <PixelGroup sprite={['g']} x={4} y={7} transform="rotate(90)" />
  </svg>)
  const group = container.querySelector('g')
  expect(group).toHaveAttribute('transform', 'rotate(90)')
  expect(group?.firstElementChild).toHaveAttribute('transform', 'translate(4 7)')
})
