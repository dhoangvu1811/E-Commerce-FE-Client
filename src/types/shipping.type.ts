export interface ShippingProvince {
  provinceId: number
  provinceName: string
}

export interface ShippingDistrict {
  districtId: number
  districtName: string
  provinceId: number
}

export interface ShippingWard {
  wardCode: string
  wardName: string
  districtId: number
}

export interface ShippingServiceItem {
  serviceId: number
  shortName: string
  serviceTypeId?: number
}

export interface ShippingQuotePayload {
  toDistrictId: number
  toWardCode: string
  serviceId: number
  serviceTypeId?: number
  insuranceValue?: number
  weight?: number
}

export interface ShippingQuote {
  serviceId: number
  serviceTypeId?: number
  serviceName?: string
  totalFee: number
  rawFee: Record<string, unknown>
}
