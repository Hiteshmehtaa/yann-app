import React from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button } from '../../components/ui/Button';
import { apiService } from '../../services/api';
import { Body, Card, DetailRow, ErrorView, GuideScreen, Loading, Muted, Title, labelsFor } from './ui';
import { useGuideResource } from './useGuideResource';

export const GuideDestinationScreen: React.FC<NativeStackScreenProps<any>> = ({ navigation, route }) => {
  const destinationId = (route.params as any).destinationId as string;
  const service = useGuideResource(`destination:${destinationId}`, () => apiService.getGuideDestination(destinationId));
  const options = useGuideResource('guide-options', () => apiService.getGuideOptions());

  const result = service.payload?.data;
  const lists = options.payload?.data;

  return (
    <GuideScreen navigation={navigation} title={result?.destination.name || 'Local guide'} onRefresh={service.reload}>
      {service.loading && !result ? (
        <Loading />
      ) : !result ? (
        <ErrorView message={service.error?.message} onRetry={service.reload} />
      ) : (
        <>
          <Card>
            <Title>{result.title}</Title>
            <Body>{result.description}</Body>
            {result.serviceTypes.length ? <DetailRow label="Tours" value={labelsFor(lists?.serviceTypes, result.serviceTypes)} /> : null}
            {result.languages.length ? <DetailRow label="Languages" value={labelsFor(lists?.languages, result.languages)} /> : null}
            {result.specialities.length ? <DetailRow label="Specialities" value={labelsFor(lists?.specialities, result.specialities)} /> : null}
            <Muted>
              {result.guideCount > 0
                ? `${result.guideCount} verified guide${result.guideCount === 1 ? '' : 's'} here${result.maxExperienceYears ? `, up to ${result.maxExperienceYears} years of experience` : ''}.`
                : 'We are still adding guides here. Send a request and our team will confirm availability.'}
            </Muted>
          </Card>

          <Card>
            <Title>{result.priceLabel}</Title>
            <Muted>Indicative price. The final amount is confirmed by our team based on date, duration, group size and tour type.</Muted>
          </Card>

          <Card>
            <Title>How it works</Title>
            <Body>1. Send your request with date and group size.</Body>
            <Body>2. Our team assigns an available, verified guide.</Body>
            <Body>3. You are notified. Their phone number unlocks three hours before the start.</Body>
          </Card>

          <Button title="Request a guide" onPress={() => navigation.navigate('GuideRequestForm', { destinationId })} />
        </>
      )}
    </GuideScreen>
  );
};
