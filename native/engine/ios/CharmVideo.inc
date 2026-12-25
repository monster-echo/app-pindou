// Loaded only by the simulator test workspace with the official sample app ID.
#import <GoogleMobileAds/GoogleMobileAds.h>

@interface CharmVideo : NSObject<GADFullScreenContentDelegate>
@property(atomic, strong) GADRewardedAd *cached;
@property(atomic, copy) NSString *showing;
@property(atomic) NSTimeInterval loaded;
@property(nonatomic) BOOL loading;
@end

@implementation CharmVideo
+ (instancetype)shared {
    static CharmVideo *bridge;
    static dispatch_once_t once;
    dispatch_once(&once, ^{ bridge = [[CharmVideo alloc] init]; });
    return bridge;
}
- (BOOL)ready {
    return self.cached && !self.showing && [NSDate timeIntervalSinceReferenceDate] - self.loaded < 3300;
}
- (void)loadTest {
    if (self.loading || self.ready || self.showing) return;
    self.loading = YES;
    static dispatch_once_t once;
    dispatch_once(&once, ^{ [[GADMobileAds sharedInstance] startWithCompletionHandler:nil]; });
    [GADRewardedAd loadWithAdUnitID:@"ca-app-pub-3940256099942544/1712485313"
                            request:[GADRequest request]
                  completionHandler:^(GADRewardedAd *ad, NSError *error) {
        self.loading = NO;
        self.loaded = [NSDate timeIntervalSinceReferenceDate];
        ad.fullScreenContentDelegate = self;
        self.cached = ad;
    }];
}
+ (NSString *)perform:(NSString *)op token:(NSString *)token {
    CharmVideo *b = [self shared];
    if ([op isEqual:@"load"]) {
        if (![[NSBundle.mainBundle objectForInfoDictionaryKey:@"GADApplicationIdentifier"]
                   isEqual:@"ca-app-pub-3940256099942544~1458002511"]) return @"";
        dispatch_async(dispatch_get_main_queue(), ^{ [b loadTest]; });
        return @"ok";
    }
    if ([op isEqual:@"ready"]) return b.ready ? @"yes" : @"";
    if ([op isEqual:@"status"]) {
        if ([b.showing isEqual:token]) return @"showing";
        return [[[NSUserDefaults standardUserDefaults] stringForKey:@"charm.earned"] isEqual:token] ? @"earned" : @"closed";
    }
    if (![op isEqual:@"show"] || !token.length || !b.ready) return @"";
    b.showing = token;
    dispatch_async(dispatch_get_main_queue(), ^{
        AppDelegate *app = (AppDelegate *)UIApplication.sharedApplication.delegate;
        UIViewController *root = app.window.rootViewController;
        GADRewardedAd *ad = b.cached;
        b.cached = nil;
        if (!root.view.window || !ad) { b.showing = nil; return; }
        [ad presentFromRootViewController:root userDidEarnRewardHandler:^{
            if ([b.showing isEqual:token])
                [[NSUserDefaults standardUserDefaults] setObject:token forKey:@"charm.earned"];
        }];
    });
    return @"ok";
}
- (void)adDidDismissFullScreenContent:(id<GADFullScreenPresentingAd>)ad {
    NSString *token = self.showing;
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 750 * NSEC_PER_MSEC), dispatch_get_main_queue(), ^{
        if ([self.showing isEqual:token]) self.showing = nil;
    });
}
- (void)ad:(id<GADFullScreenPresentingAd>)ad didFailToPresentFullScreenContentWithError:(NSError *)error {
    self.showing = nil;
}
@end
