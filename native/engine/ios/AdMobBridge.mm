#import "AppDelegate.h"
#import <UserMessagingPlatform/UserMessagingPlatform.h>
#if TARGET_OS_SIMULATOR || DEBUG
#define REWARD_UNIT @"ca-app-pub-3940256099942544/1712485313"
#else
#define REWARD_UNIT @"ca-app-pub-2271052258925299/2105579617"
#endif
#import <GoogleMobileAds/GoogleMobileAds.h>

@interface CharmVideo : NSObject<GADFullScreenContentDelegate>
@property(atomic, strong) GADRewardedAd *cached;
@property(atomic, copy) NSString *showing;
@property(atomic) NSTimeInterval loaded;
@property(nonatomic) BOOL loading;
@property(nonatomic) BOOL updating;
@property(nonatomic) BOOL wanted;
@property(nonatomic) NSInteger generation;
@property(atomic) BOOL allowed;
@property(atomic) BOOL optionsRequired;
@end

@implementation CharmVideo
+ (instancetype)shared {
    static CharmVideo *bridge;
    static dispatch_once_t once;
    dispatch_once(&once, ^{ bridge = [[CharmVideo alloc] init]; });
    return bridge;
}
- (BOOL)ready {
    return self.allowed && self.cached && !self.showing && [NSDate timeIntervalSinceReferenceDate] - self.loaded < 3300;
}
- (UIViewController *)root {
    AppDelegate *app = (AppDelegate *)UIApplication.sharedApplication.delegate;
    return app.window.rootViewController;
}
- (void)updated:(NSError *)error {
    UMPConsentInformation *info = UMPConsentInformation.sharedInstance;
    self.updating = NO;
    self.optionsRequired = info.privacyOptionsRequirementStatus == UMPPrivacyOptionsRequirementStatusRequired;
    self.allowed = !error && info.canRequestAds;
    if (self.allowed && self.wanted) [self loadVideo];
}
- (void)consent:(BOOL)options {
    if (self.updating || self.showing || !self.root.view.window) return;
    self.updating = YES;
    self.allowed = NO;
    self.cached = nil;
    self.generation++;
    self.loading = NO;
    void (^done)(NSError *) = ^(NSError *error) { [self updated:error]; };
    if (options) {
        [UMPConsentForm presentPrivacyOptionsFormFromViewController:self.root completionHandler:done];
        return;
    }
    [UMPConsentInformation.sharedInstance requestConsentInfoUpdateWithParameters:[[UMPRequestParameters alloc] init]
        completionHandler:^(NSError *error) {
            if (error) { done(error); return; }
            [UMPConsentForm loadAndPresentIfRequiredFromViewController:self.root completionHandler:done];
        }];
}
- (void)loadVideo {
    self.wanted = YES;
    if (!self.allowed && !self.updating) { [self consent:NO]; return; }
    if (!self.allowed || self.loading || self.ready || self.showing) return;
    NSInteger request = self.generation;
    self.wanted = NO;
    self.loading = YES;
    static dispatch_once_t once;
    dispatch_once(&once, ^{ [[GADMobileAds sharedInstance] startWithCompletionHandler:nil]; });
    [GADRewardedAd loadWithAdUnitID:REWARD_UNIT
                            request:[GADRequest request]
                  completionHandler:^(GADRewardedAd *ad, NSError *error) {
        if (request != self.generation) return;
        self.loading = NO;
        self.loaded = [NSDate timeIntervalSinceReferenceDate];
        ad.fullScreenContentDelegate = self;
        self.cached = ad;
    }];
}
+ (NSString *)perform:(NSString *)op token:(NSString *)token {
    CharmVideo *b = [self shared];
    if ([op isEqual:@"optionsRequired"]) return b.optionsRequired ? @"yes" : @"";
    if ([op isEqual:@"consent"] || [op isEqual:@"options"]) {
        dispatch_async(dispatch_get_main_queue(), ^{ [b consent:[op isEqual:@"options"]]; });
        return @"ok";
    }
    if ([op isEqual:@"load"]) {
        dispatch_async(dispatch_get_main_queue(), ^{ [b loadVideo]; });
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
        if (!b.allowed || !root.view.window || !ad) { b.showing = nil; return; }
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
