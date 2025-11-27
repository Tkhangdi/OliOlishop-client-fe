import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class GoogleMapsService {
  private autocompleteService: any = null;
  private placesService: any = null;

  constructor() {
    this.initializeServices();
  }

  /**
   * Initialize Google Places services
   */
  private initializeServices(): void {
    if (
      typeof (window as any).google !== 'undefined' &&
      (window as any).google.maps
    ) {
      this.autocompleteService = new (
        window as any
      ).google.maps.places.AutocompleteService();
      // Create a dummy element for PlacesService
      const dummyElement = document.createElement('div');
      this.placesService = new (window as any).google.maps.places.PlacesService(
        dummyElement
      );
    }
  }

  /**
   * Get autocomplete predictions for address
   * Returns predictions based on input text
   * @param input Search text
   * @param bounds Optional bounds to restrict search area {bounds: {north, south, east, west}}
   * @param componentRestrictions Optional component restrictions
   */
  getAutocompletePredictions(
    input: string,
    bounds?: any,
    componentRestrictions?: any
  ): Promise<any[]> {
    return new Promise((resolve, reject) => {
      if (!this.autocompleteService) {
        reject(new Error('Autocomplete service not initialized'));
        return;
      }

      const request: any = {
        input: input,
        componentRestrictions: componentRestrictions || {
          country: 'vn', // Restrict to Vietnam
        },
      };

      // Add bounds if provided to restrict search area
      if (bounds) {
        request.bounds = bounds;
      }

      this.autocompleteService.getPlacePredictions(
        request,
        (predictions: any, status: any) => {
          if (
            status ===
              (window as any).google.maps.places.PlacesServiceStatus.OK &&
            predictions
          ) {
            resolve(predictions);
          } else if (
            status ===
            (window as any).google.maps.places.PlacesServiceStatus.ZERO_RESULTS
          ) {
            resolve([]);
          } else {
            reject(new Error(`Places service error: ${status}`));
          }
        }
      );
    });
  }

  /**
   * Get place details including coordinates
   */
  getPlaceDetails(placeId: string): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!this.placesService) {
        reject(new Error('Places service not initialized'));
        return;
      }

      const request: any = {
        placeId: placeId,
        fields: ['formatted_address', 'geometry', 'address_components', 'name'],
      };

      this.placesService.getDetails(request, (place: any, status: any) => {
        if (
          status ===
            (window as any).google.maps.places.PlacesServiceStatus.OK &&
          place
        ) {
          resolve(place);
        } else {
          reject(new Error(`Could not fetch place details: ${status}`));
        }
      });
    });
  }

  /**
   * Extract street address from place result
   */
  extractAddressComponents(place: any): {
    street: string;
    city: string;
    state: string;
    country: string;
  } {
    let street = '';
    let city = '';
    let state = '';
    let country = '';

    if (place.address_components) {
      place.address_components.forEach((component: any) => {
        const componentType = component.types[0];

        if (componentType === 'street_number') {
          street = component.short_name + ' ' + street;
        }
        if (componentType === 'route') {
          street += component.short_name;
        }
        if (
          componentType === 'locality' ||
          componentType === 'administrative_area_level_2'
        ) {
          city = component.short_name;
        }
        if (componentType === 'administrative_area_level_1') {
          state = component.short_name;
        }
        if (componentType === 'country') {
          country = component.short_name;
        }
      });
    }

    return {
      street: street.trim(),
      city,
      state,
      country,
    };
  }
}
