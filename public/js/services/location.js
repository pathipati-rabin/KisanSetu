import { reverseGeocode } from './api.js';

export function detectIndianDistrict() {
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
            reject(new Error('Geolocation is not supported. Please enter your location manually.'));
            return;
        }

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude: lat, longitude: lon } = position.coords;
                try {
                    const data = await reverseGeocode(lat, lon);
                    if (data.address && data.address.country_code === 'in') {
                        const district = data.address.state_district || data.address.city || data.address.county;
                        if (district && data.address.state) {
                            resolve({ lat, lon, location: `${district}, ${data.address.state}` });
                            return;
                        }
                        reject(new Error('Could not pinpoint district. Please enter manually.'));
                        return;
                    }
                    reject(new Error('Service is available only in India. Please enter location.'));
                } catch {
                    reject(new Error('Could not determine city. Please enter it manually.'));
                }
            },
            () => {
                reject(new Error('Could not detect location. Please enter it manually.'));
            }
        );
    });
}
